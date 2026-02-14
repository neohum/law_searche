import { describe, it, expect, vi, beforeEach } from "vitest";
import { mockCallClaude } from "../mocks/anthropic";
import {
  VERIFIER_RESPONSE_VERIFIED,
  VERIFIER_RESPONSE_PARTIAL,
  VERIFIER_RESPONSE_UNVERIFIED,
  VERIFIER_RESPONSE_MALFORMED,
  ANALYST_FULL_ANSWER,
  ANALYST_NO_CITATIONS,
} from "../fixtures/claude-responses";
import { SEARCH_RESULTS_HOUSING, EMPTY_SEARCH_RESULTS } from "../fixtures/search-results";

const callClaudeMock = mockCallClaude(VERIFIER_RESPONSE_VERIFIED);
vi.mock("@/lib/anthropic", () => ({
  callClaude: (...args: unknown[]) => callClaudeMock(...args),
}));

import { runVerifier } from "@/lib/agents/verifier";

describe("runVerifier", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    callClaudeMock.mockResolvedValue(VERIFIER_RESPONSE_VERIFIED);
  });

  it("calls Claude with temperature=0.0 and maxTokens=500", async () => {
    await runVerifier(ANALYST_FULL_ANSWER, SEARCH_RESULTS_HOUSING);
    expect(callClaudeMock).toHaveBeenCalledOnce();
    const callArgs = callClaudeMock.mock.calls[0][0];
    expect(callArgs.temperature).toBe(0.0);
    expect(callArgs.maxTokens).toBe(500);
  });

  it("parses verified response correctly", async () => {
    const result = await runVerifier(ANALYST_FULL_ANSWER, SEARCH_RESULTS_HOUSING);
    expect(result.status).toBe("verified");
    expect(result.cited_articles).toHaveLength(2);
    expect(result.found_articles).toHaveLength(2);
    expect(result.missing_articles).toHaveLength(0);
  });

  it("parses partial verification response", async () => {
    callClaudeMock.mockResolvedValue(VERIFIER_RESPONSE_PARTIAL);
    const result = await runVerifier(ANALYST_FULL_ANSWER, SEARCH_RESULTS_HOUSING);
    expect(result.status).toBe("partial");
    expect(result.missing_articles).toHaveLength(1);
    expect(result.missing_articles[0].article_number).toBe("제5조");
  });

  it("parses unverified response", async () => {
    callClaudeMock.mockResolvedValue(VERIFIER_RESPONSE_UNVERIFIED);
    const result = await runVerifier(ANALYST_FULL_ANSWER, SEARCH_RESULTS_HOUSING);
    expect(result.status).toBe("unverified");
    expect(result.found_articles).toHaveLength(0);
    expect(result.missing_articles).toHaveLength(1);
  });

  it("returns fallback on malformed JSON response", async () => {
    callClaudeMock.mockResolvedValue(VERIFIER_RESPONSE_MALFORMED);
    const result = await runVerifier(ANALYST_FULL_ANSWER, SEARCH_RESULTS_HOUSING);
    expect(result.status).toBe("unverified");
    expect(result.cited_articles).toEqual([]);
    expect(result.found_articles).toEqual([]);
    expect(result.missing_articles).toEqual([]);
    expect(result.details).toBe("검증 결과를 파싱할 수 없습니다.");
  });

  it("includes analyst answer in the message to Claude", async () => {
    await runVerifier(ANALYST_FULL_ANSWER, SEARCH_RESULTS_HOUSING);
    const callArgs = callClaudeMock.mock.calls[0][0];
    const userContent = callArgs.messages[0].content;
    expect(userContent).toContain(ANALYST_FULL_ANSWER);
  });

  it("includes search context with law name and article number", async () => {
    await runVerifier(ANALYST_FULL_ANSWER, SEARCH_RESULTS_HOUSING);
    const callArgs = callClaudeMock.mock.calls[0][0];
    const userContent = callArgs.messages[0].content;
    expect(userContent).toContain("[주택임대차보호법] 제3조");
    expect(userContent).toContain("[주택임대차보호법] 제3조의2");
  });

  it("handles answer with no citations", async () => {
    callClaudeMock.mockResolvedValue(VERIFIER_RESPONSE_UNVERIFIED);
    const result = await runVerifier(ANALYST_NO_CITATIONS, SEARCH_RESULTS_HOUSING);
    expect(result.status).toBe("unverified");
  });

  it("handles empty search results", async () => {
    callClaudeMock.mockResolvedValue(VERIFIER_RESPONSE_UNVERIFIED);
    const result = await runVerifier(ANALYST_FULL_ANSWER, EMPTY_SEARCH_RESULTS);
    expect(result).toBeDefined();
    expect(callClaudeMock).toHaveBeenCalledOnce();
  });

  it("returns correct details string from verified response", async () => {
    const result = await runVerifier(ANALYST_FULL_ANSWER, SEARCH_RESULTS_HOUSING);
    expect(result.details).toBe("모든 인용 조항이 검색 결과에서 확인되었습니다.");
  });
});
