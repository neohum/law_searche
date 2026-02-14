import { describe, it, expect, vi, beforeEach } from "vitest";
import { mockStreamClaude } from "../mocks/anthropic";
import {
  SEARCH_RESULTS_HOUSING,
  EMPTY_SEARCH_RESULTS,
  SEARCH_RESULTS_CIVIL,
} from "../fixtures/search-results";
import { ANALYST_CHUNKS } from "../fixtures/claude-responses";

const streamClaudeMock = mockStreamClaude(ANALYST_CHUNKS);
vi.mock("@/lib/anthropic", () => ({
  streamClaude: (...args: unknown[]) => streamClaudeMock(...args),
}));

import { runAnalyst } from "@/lib/agents/analyst";

describe("runAnalyst", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls streamClaude with correct parameters", () => {
    runAnalyst("보증금 반환 청구 방법", SEARCH_RESULTS_HOUSING);
    expect(streamClaudeMock).toHaveBeenCalledOnce();
    const callArgs = streamClaudeMock.mock.calls[0][0];
    expect(callArgs.temperature).toBe(0.3);
    expect(callArgs.maxTokens).toBe(4096);
    expect(callArgs.cacheSystem).toBe(true);
  });

  it("builds context from SearchResult[] with law name and article", () => {
    runAnalyst("테스트", SEARCH_RESULTS_HOUSING);
    const callArgs = streamClaudeMock.mock.calls[0][0];
    const userMessage = callArgs.messages[0].content;
    expect(userMessage).toContain("[주택임대차보호법] 제3조 (대항력 등)");
    expect(userMessage).toContain("[주택임대차보호법] 제3조의2 (보증금의 회수)");
  });

  it("handles empty search results with fallback message", () => {
    runAnalyst("테스트", EMPTY_SEARCH_RESULTS);
    const callArgs = streamClaudeMock.mock.calls[0][0];
    const userMessage = callArgs.messages[0].content;
    expect(userMessage).toContain("검색된 법률 조항이 없습니다");
  });

  it("includes user query in the message", () => {
    runAnalyst("임대차 해지 요건", SEARCH_RESULTS_CIVIL);
    const callArgs = streamClaudeMock.mock.calls[0][0];
    const userMessage = callArgs.messages[0].content;
    expect(userMessage).toContain("사용자 질문: 임대차 해지 요건");
  });

  it("returns a consumable stream object", () => {
    const stream = runAnalyst("테스트", SEARCH_RESULTS_HOUSING);
    expect(stream).toBeDefined();
    expect(typeof stream.on).toBe("function");
    expect(typeof stream.finalMessage).toBe("function");
  });

  it("stream emits text chunks via on('text') callback", async () => {
    const stream = runAnalyst("테스트", SEARCH_RESULTS_HOUSING);
    const collected: string[] = [];
    stream.on("text", (text: string) => {
      collected.push(text);
    });
    await stream.finalMessage();
    expect(collected).toEqual(ANALYST_CHUNKS);
  });

  it("separates search results with --- divider", () => {
    runAnalyst("테스트", SEARCH_RESULTS_HOUSING);
    const callArgs = streamClaudeMock.mock.calls[0][0];
    const userMessage = callArgs.messages[0].content;
    expect(userMessage).toContain("---");
  });

  it("omits article title parentheses when title is null", () => {
    const resultsNoTitle = [
      {
        ...SEARCH_RESULTS_CIVIL[0],
        article_title: null,
      },
    ];
    runAnalyst("테스트", resultsNoTitle);
    const callArgs = streamClaudeMock.mock.calls[0][0];
    const userMessage = callArgs.messages[0].content;
    expect(userMessage).toContain("[민법] 제1조\n");
    expect(userMessage).not.toContain("(null)");
  });
});
