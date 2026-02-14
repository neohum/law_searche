"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import type { ChatMessage, VerificationResult, SearchResult } from "@/types/legal";
import { LegalBadge } from "./legal-badge";

export function ChatWindow() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [pipelineStatus, setPipelineStatus] = useState<string | null>(null);
  const [streamingText, setStreamingText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingText, scrollToBottom]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = { role: "user", content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);
    setStreamingText("");
    setPipelineStatus(null);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage.content,
          history: messages,
        }),
      });

      if (!response.ok) throw new Error("API request failed");
      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";
      let fullText = "";
      let verification: VerificationResult | undefined;
      let retrievedArticles: SearchResult[] | undefined;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        accumulated += decoder.decode(value, { stream: true });
        const lines = accumulated.split("\n");
        accumulated = lines.pop() || "";

        let eventType = "";
        for (const line of lines) {
          if (line.startsWith("event: ")) {
            eventType = line.slice(7);
          } else if (line.startsWith("data: ") && eventType) {
            let data: any;
            try {
              data = JSON.parse(line.slice(6));
            } catch {
              continue;
            }

            switch (eventType) {
              case "status":
                setPipelineStatus(data.status);
                break;
              case "retriever_done":
                retrievedArticles = data.results;
                setPipelineStatus("analyzing");
                break;
              case "text":
                fullText += data.text;
                setStreamingText(fullText);
                break;
              case "verification":
                verification = data;
                break;
              case "done":
                setMessages((prev) => [
                  ...prev,
                  {
                    role: "assistant",
                    content: fullText,
                    verification,
                    retrievedArticles,
                  },
                ]);
                setStreamingText("");
                setPipelineStatus(null);
                break;
              case "error":
                throw new Error(data.error);
            }
            eventType = "";
          }
        }
      }
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : "오류가 발생했습니다.";
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `오류: ${errorMsg}` },
      ]);
      setStreamingText("");
      setPipelineStatus(null);
    } finally {
      setIsLoading(false);
    }
  };

  const statusLabel: Record<string, string> = {
    retrieving: "관련 법률 검색 중...",
    analyzing: "법률 분석 중...",
    verifying: "인용 검증 중...",
  };

  return (
    <div className="flex h-full flex-col">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.length === 0 && !streamingText && (
          <div className="flex h-full items-center justify-center">
            <div className="text-center text-gray-400">
              <h2 className="text-xl font-semibold mb-2">법률 검색 AI</h2>
              <p className="text-sm">법률 관련 질문을 입력해주세요.</p>
              <p className="text-xs mt-1 text-gray-500">
                예: &quot;근로자가 부당해고를 당했을 때 어떻게 대처해야 하나요?&quot;
              </p>
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                msg.role === "user"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100"
              }`}
            >
              <div className="whitespace-pre-wrap text-sm leading-relaxed break-words">
                {msg.content}
              </div>
              {msg.verification && (
                <div className="mt-2 border-t border-gray-200 dark:border-gray-700 pt-2">
                  <LegalBadge verification={msg.verification} />
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Streaming message */}
        {(streamingText || pipelineStatus) && (
          <div className="flex justify-start">
            <div className="max-w-[80%] rounded-2xl px-4 py-3 bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100">
              {pipelineStatus && !streamingText && (
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
                  {statusLabel[pipelineStatus] || pipelineStatus}
                </div>
              )}
              {streamingText && (
                <>
                  <div className="whitespace-pre-wrap text-sm leading-relaxed break-words">
                    {streamingText}
                  </div>
                  {pipelineStatus === "verifying" && (
                    <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                      <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-yellow-500 border-t-transparent" />
                      인용 검증 중...
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 dark:border-gray-700 px-4 py-4">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="법률 질문을 입력하세요..."
            className="flex-1 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            전송
          </button>
        </form>
      </div>
    </div>
  );
}
