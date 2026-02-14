import { describe, it, expect, vi, beforeEach } from "vitest";
import { createMockStream } from "../mocks/anthropic";
import {
  RETRIEVER_RESPONSE_VALID,
  VERIFIER_RESPONSE_VERIFIED,
  VERIFIER_RESPONSE_PARTIAL,
  ANALYST_CHUNKS,
} from "../fixtures/claude-responses";
import { RPC_RESULT_ROWS } from "../fixtures/search-results";

// Mock all external dependencies
const callClaudeMock = vi.fn();
const streamClaudeMock = vi.fn();
vi.mock("@/lib/anthropic", () => ({
  callClaude: (...args: unknown[]) => callClaudeMock(...args),
  streamClaude: (...args: unknown[]) => streamClaudeMock(...args),
}));

const embedQueryMock = vi.fn().mockResolvedValue(new Array(1024).fill(0.01));
vi.mock("@/lib/voyage", () => ({
  embedQuery: (...args: unknown[]) => embedQueryMock(...args),
}));

const rpcMock = vi.fn();
vi.mock("@/lib/supabase", () => ({
  getSupabase: () => ({ rpc: (...args: unknown[]) => rpcMock(...args) }),
}));

import { runRetriever } from "@/lib/agents/retriever";
import { runAnalyst } from "@/lib/agents/analyst";
import { runVerifier } from "@/lib/agents/verifier";

describe("Pipeline Integration: Retriever → Analyst → Verifier", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Retriever: callClaude returns search terms
    callClaudeMock.mockResolvedValueOnce(RETRIEVER_RESPONSE_VALID);
    // Supabase RPC returns results
    rpcMock.mockResolvedValue({ data: RPC_RESULT_ROWS, error: null });
    // Analyst: streamClaude returns stream
    streamClaudeMock.mockReturnValue(createMockStream(ANALYST_CHUNKS));
    // Verifier: callClaude returns verification
    callClaudeMock.mockResolvedValueOnce(VERIFIER_RESPONSE_VERIFIED);
  });

  it("runs the full pipeline: query → search → answer → verify", async () => {
    // Step 1: Retriever
    const { output, results } = await runRetriever("보증금 반환 방법");
    expect(output.keywords.length).toBeGreaterThan(0);
    expect(results.length).toBeGreaterThan(0);

    // Step 2: Analyst
    const stream = runAnalyst("보증금 반환 방법", results);
    let fullAnswer = "";
    stream.on("text", (text: string) => {
      fullAnswer += text;
    });
    await stream.finalMessage();
    expect(fullAnswer.length).toBeGreaterThan(0);

    // Step 3: Verifier
    const verification = await runVerifier(fullAnswer, results);
    expect(verification.status).toBeDefined();
    expect(["verified", "partial", "unverified"]).toContain(verification.status);
  });

  it("handles retriever failure gracefully", async () => {
    callClaudeMock.mockReset();
    callClaudeMock.mockRejectedValueOnce(new Error("API timeout"));

    await expect(runRetriever("테스트")).rejects.toThrow("API timeout");
  });

  it("handles empty search results through the pipeline", async () => {
    rpcMock.mockResolvedValue({ data: [], error: null });
    callClaudeMock.mockReset();
    callClaudeMock.mockResolvedValueOnce(RETRIEVER_RESPONSE_VALID);
    callClaudeMock.mockResolvedValueOnce(VERIFIER_RESPONSE_PARTIAL);

    const { results } = await runRetriever("존재하지 않는 법률");
    expect(results).toHaveLength(0);

    // Analyst should still work with empty results
    const stream = runAnalyst("테스트", results);
    let answer = "";
    stream.on("text", (text: string) => {
      answer += text;
    });
    await stream.finalMessage();

    // Verifier receives the answer
    const verification = await runVerifier(answer, results);
    expect(verification).toBeDefined();
  });

  it("passes SearchResult[] shape consistently between agents", async () => {
    const { results } = await runRetriever("테스트");

    // Verify SearchResult shape from retriever
    for (const r of results) {
      expect(r).toHaveProperty("id");
      expect(r).toHaveProperty("law_name");
      expect(r).toHaveProperty("article_number");
      expect(r).toHaveProperty("content");
    }

    // These same results are accepted by analyst and verifier
    const stream = runAnalyst("테스트", results);
    expect(stream).toBeDefined();

    callClaudeMock.mockResolvedValueOnce(VERIFIER_RESPONSE_VERIFIED);
    const verification = await runVerifier("test answer", results);
    expect(verification).toBeDefined();
  });

  it("verifier detects hallucinated citations", async () => {
    callClaudeMock.mockReset();
    callClaudeMock.mockResolvedValueOnce(RETRIEVER_RESPONSE_VALID);
    callClaudeMock.mockResolvedValueOnce(VERIFIER_RESPONSE_PARTIAL);

    const { results } = await runRetriever("테스트");
    const verification = await runVerifier(
      "제3조와 제5조에 따르면...",
      results
    );
    expect(verification.status).toBe("partial");
    expect(verification.missing_articles.length).toBeGreaterThan(0);
  });
});
