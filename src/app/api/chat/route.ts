import { streamClaude } from "@/lib/anthropic";
import { runRetriever } from "@/lib/agents/retriever";
import { runAnalyst } from "@/lib/agents/analyst";
import { runVerifier } from "@/lib/agents/verifier";
import { NextRequest } from "next/server";

let dbChecked = false;
let dbReady = false;

async function isDBReady(): Promise<boolean> {
  if (dbChecked) return dbReady;
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY || !process.env.VOYAGE_API_KEY) {
    dbChecked = true;
    dbReady = false;
    return false;
  }
  try {
    const { getSupabase } = await import("@/lib/supabase");
    const supabase = getSupabase();
    const { error } = await supabase.from("legal_articles").select("id").limit(1);
    dbReady = !error;
  } catch {
    dbReady = false;
  }
  dbChecked = true;
  return dbReady;
}

export async function POST(request: NextRequest) {
  const { message, history = [] } = await request.json();

  if (!message || typeof message !== "string") {
    return new Response(JSON.stringify({ error: "message is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: string) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${data}\n\n`)
        );
      };

      try {
        if (await isDBReady()) {
          // Full pipeline: Retriever → Analyst → Verifier
          send("status", JSON.stringify({ status: "retrieving" }));

          const { output: retrieverOutput, results: searchResults } =
            await runRetriever(message);

          send(
            "retriever_done",
            JSON.stringify({
              query: retrieverOutput,
              results: searchResults.map((r) => ({
                id: r.id,
                law_name: r.law_name,
                article_number: r.article_number,
                article_title: r.article_title,
                similarity: r.similarity,
              })),
              resultCount: searchResults.length,
            })
          );

          send("status", JSON.stringify({ status: "analyzing" }));

          let fullAnswer = "";
          const analystStream = runAnalyst(message, searchResults);

          analystStream.on("text", (text) => {
            fullAnswer += text;
            send("text", JSON.stringify({ text }));
          });

          await analystStream.finalMessage();

          send("status", JSON.stringify({ status: "verifying" }));

          const verification = await runVerifier(fullAnswer, searchResults);

          send("verification", JSON.stringify(verification));
        } else {
          // Fallback: direct Claude streaming (no DB)
          send("status", JSON.stringify({ status: "analyzing" }));

          const messages = [
            ...history.map((m: { role: string; content: string }) => ({
              role: m.role as "user" | "assistant",
              content: m.content,
            })),
            { role: "user" as const, content: message },
          ];

          const messageStream = streamClaude({
            system:
              "당신은 한국 법률 전문 AI 어시스턴트입니다. 사용자의 법률 관련 질문에 정확하고 이해하기 쉽게 답변해주세요. 관련 법률 조항을 인용할 때는 반드시 '제N조' 형식으로 표기하세요. 참고: 현재 법률 데이터베이스가 연결되지 않아 일반 지식으로 답변합니다. 답변 마지막에 반드시 다음 안내를 포함하세요:\n\n**전문 상담 안내**\n더 자세한 법률 상담이 필요하시면 test사무소로 연락해주세요.\n- 이메일: neohum77@gmail.com\n- 전화: 010-2048-6129",
            messages,
            temperature: 0.3,
            maxTokens: 4096,
          });

          messageStream.on("text", (text) => {
            send("text", JSON.stringify({ text }));
          });

          await messageStream.finalMessage();
        }

        send("done", JSON.stringify({ status: "done" }));
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";
        console.error("Pipeline error:", errorMessage);
        send("error", JSON.stringify({ error: errorMessage }));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
