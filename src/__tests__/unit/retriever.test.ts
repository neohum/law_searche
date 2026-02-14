import { describe, it, expect, vi, beforeEach } from "vitest";
import { mockCallClaude } from "../mocks/anthropic";
import { mockEmbedQuery } from "../mocks/voyage";
import { createMockSupabase, mockGetSupabase } from "../mocks/supabase";
import {
  RETRIEVER_RESPONSE_VALID,
  RETRIEVER_RESPONSE_NO_KEYWORDS,
  RETRIEVER_RESPONSE_MALFORMED,
} from "../fixtures/claude-responses";
import { RPC_RESULT_ROWS } from "../fixtures/search-results";

// Mock external modules
const callClaudeMock = mockCallClaude(RETRIEVER_RESPONSE_VALID);
vi.mock("@/lib/anthropic", () => ({
  callClaude: (...args: unknown[]) => callClaudeMock(...args),
}));

const embedQueryMock = mockEmbedQuery();
vi.mock("@/lib/voyage", () => ({
  embedQuery: (...args: unknown[]) => embedQueryMock(...args),
}));

const { client: supabaseClient, mocks: supabaseMocks } = createMockSupabase({
  rpcResult: { data: RPC_RESULT_ROWS, error: null },
});
const getSupabaseMock = mockGetSupabase(supabaseClient);
vi.mock("@/lib/supabase", () => ({
  getSupabase: (...args: unknown[]) => getSupabaseMock(...args),
}));

import { runRetriever } from "@/lib/agents/retriever";

describe("runRetriever", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    callClaudeMock.mockResolvedValue(RETRIEVER_RESPONSE_VALID);
    supabaseMocks.rpc.mockResolvedValue({
      data: RPC_RESULT_ROWS,
      error: null,
    });
  });

  it("calls Claude with user query to generate search terms", async () => {
    await runRetriever("전세 보증금을 못 돌려받으면 어떻게 하나요?");
    expect(callClaudeMock).toHaveBeenCalledOnce();
    const callArgs = callClaudeMock.mock.calls[0][0];
    expect(callArgs.messages[0].content).toBe(
      "전세 보증금을 못 돌려받으면 어떻게 하나요?"
    );
    expect(callArgs.temperature).toBe(0.1);
    expect(callArgs.maxTokens).toBe(300);
  });

  it("parses valid JSON response from Claude", async () => {
    const { output } = await runRetriever("임대차 보증금 반환");
    expect(output.search_query).toBe("임대차 보증금 반환 청구");
    expect(output.keywords).toEqual(["임대차", "보증금", "반환", "청구"]);
    expect(output.estimated_laws).toEqual(["주택임대차보호법", "민법"]);
  });

  it("falls back to original query on malformed Claude response", async () => {
    callClaudeMock.mockResolvedValue(RETRIEVER_RESPONSE_MALFORMED);
    const { output } = await runRetriever("테스트 질문");
    expect(output.search_query).toBe("테스트 질문");
    expect(output.keywords).toEqual([]);
    expect(output.estimated_laws).toEqual([]);
  });

  it("embeds the search query via Voyage AI", async () => {
    await runRetriever("테스트");
    expect(embedQueryMock).toHaveBeenCalledOnce();
    expect(embedQueryMock).toHaveBeenCalledWith("임대차 보증금 반환 청구");
  });

  it("uses keywords for query_text when keywords are present", async () => {
    await runRetriever("테스트");
    expect(supabaseMocks.rpc).toHaveBeenCalledWith(
      "hybrid_search",
      expect.objectContaining({
        query_text: "임대차 보증금 반환 청구",
        match_count: 10,
        keyword_weight: 0.5,
        vector_weight: 0.5,
      })
    );
  });

  it("uses search_query for query_text when no keywords", async () => {
    callClaudeMock.mockResolvedValue(RETRIEVER_RESPONSE_NO_KEYWORDS);
    await runRetriever("신의칙 위반");
    expect(supabaseMocks.rpc).toHaveBeenCalledWith(
      "hybrid_search",
      expect.objectContaining({
        query_text: "신의칙 위반",
      })
    );
  });

  it("maps RPC results to SearchResult[]", async () => {
    const { results } = await runRetriever("테스트");
    expect(results).toHaveLength(2);
    expect(results[0]).toMatchObject({
      id: "uuid-1",
      law_name: "민법",
      article_number: "제1조",
      article_title: "법원",
      similarity: 0.92,
      rank_score: 0.85,
    });
  });

  it("returns empty results on RPC error", async () => {
    supabaseMocks.rpc.mockResolvedValue({
      data: null,
      error: { message: "RPC failed" },
    });
    const { results } = await runRetriever("테스트");
    expect(results).toEqual([]);
  });

  it("returns empty results when RPC returns null data", async () => {
    supabaseMocks.rpc.mockResolvedValue({ data: null, error: null });
    const { results } = await runRetriever("테스트");
    expect(results).toEqual([]);
  });

  it("passes embedding as JSON string to RPC", async () => {
    await runRetriever("테스트");
    const rpcCall = supabaseMocks.rpc.mock.calls[0];
    const params = rpcCall[1];
    // Should be a JSON string of the embedding array
    expect(typeof params.query_embedding).toBe("string");
    const parsed = JSON.parse(params.query_embedding);
    expect(Array.isArray(parsed)).toBe(true);
    expect(parsed).toHaveLength(1024);
  });
});
