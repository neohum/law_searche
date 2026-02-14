import { describe, it, expect, vi, beforeEach } from "vitest";
import { createMockStream } from "../mocks/anthropic";
import {
  RETRIEVER_RESPONSE_VALID,
  VERIFIER_RESPONSE_VERIFIED,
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

// Mock NextRequest
vi.mock("next/server", () => ({
  NextRequest: class {
    private body: string;
    constructor(url: string, init?: { method?: string; body?: string }) {
      this.body = init?.body || "";
    }
    async json() {
      return JSON.parse(this.body);
    }
  },
}));

import { POST } from "@/app/api/chat/route";
import { NextRequest } from "next/server";

async function readSSEStream(response: Response): Promise<string[]> {
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  const events: string[] = [];
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      if (line.trim()) events.push(line);
    }
  }
  if (buffer.trim()) events.push(buffer);
  return events;
}

function parseSSEEvent(raw: string): { event: string; data: unknown } {
  const eventMatch = raw.match(/event: (.+)/);
  const dataMatch = raw.match(/data: (.+)/);
  return {
    event: eventMatch?.[1] || "",
    data: dataMatch ? JSON.parse(dataMatch[1]) : null,
  };
}

describe("POST /api/chat", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    callClaudeMock.mockResolvedValueOnce(RETRIEVER_RESPONSE_VALID);
    rpcMock.mockResolvedValue({ data: RPC_RESULT_ROWS, error: null });
    streamClaudeMock.mockReturnValue(createMockStream(ANALYST_CHUNKS));
    callClaudeMock.mockResolvedValueOnce(VERIFIER_RESPONSE_VERIFIED);
  });

  it("returns 400 when message is missing", async () => {
    const request = new NextRequest("http://localhost/api/chat", {
      method: "POST",
      body: JSON.stringify({}),
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("message is required");
  });

  it("returns 400 when message is not a string", async () => {
    const request = new NextRequest("http://localhost/api/chat", {
      method: "POST",
      body: JSON.stringify({ message: 123 }),
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it("returns SSE response with correct headers", async () => {
    const request = new NextRequest("http://localhost/api/chat", {
      method: "POST",
      body: JSON.stringify({ message: "테스트 질문" }),
    });
    const response = await POST(request);
    expect(response.headers.get("Content-Type")).toBe("text/event-stream");
    expect(response.headers.get("Cache-Control")).toBe("no-cache");
    expect(response.headers.get("Connection")).toBe("keep-alive");
  });

  it("emits SSE events in correct order", async () => {
    const request = new NextRequest("http://localhost/api/chat", {
      method: "POST",
      body: JSON.stringify({ message: "보증금 반환 방법" }),
    });
    const response = await POST(request);
    const rawEvents = await readSSEStream(response);
    const events = rawEvents.map(parseSSEEvent);

    // Find the ordered event types
    const eventTypes = events.map((e) => e.event);

    // Expected order: status(retrieving) → retriever_done → status(analyzing) → text... → status(verifying) → verification → done
    expect(eventTypes[0]).toBe("status");
    expect((events[0].data as { status: string }).status).toBe("retrieving");

    expect(eventTypes[1]).toBe("retriever_done");

    expect(eventTypes[2]).toBe("status");
    expect((events[2].data as { status: string }).status).toBe("analyzing");

    // Text events should exist
    const textEvents = events.filter((e) => e.event === "text");
    expect(textEvents.length).toBeGreaterThan(0);

    // Verification and done should be at the end
    const lastEvents = eventTypes.slice(-3);
    expect(lastEvents).toContain("status");
    expect(lastEvents).toContain("verification");
    expect(lastEvents).toContain("done");
  });

  it("emits retriever_done with result count", async () => {
    const request = new NextRequest("http://localhost/api/chat", {
      method: "POST",
      body: JSON.stringify({ message: "테스트" }),
    });
    const response = await POST(request);
    const rawEvents = await readSSEStream(response);
    const events = rawEvents.map(parseSSEEvent);

    const retrieverDone = events.find((e) => e.event === "retriever_done");
    expect(retrieverDone).toBeDefined();
    const data = retrieverDone!.data as { resultCount: number };
    expect(data.resultCount).toBe(2);
  });

  it("emits error event on pipeline failure", async () => {
    callClaudeMock.mockReset();
    callClaudeMock.mockRejectedValue(new Error("API failure"));

    const request = new NextRequest("http://localhost/api/chat", {
      method: "POST",
      body: JSON.stringify({ message: "테스트" }),
    });
    const response = await POST(request);
    const rawEvents = await readSSEStream(response);
    const events = rawEvents.map(parseSSEEvent);

    const errorEvent = events.find((e) => e.event === "error");
    expect(errorEvent).toBeDefined();
    expect((errorEvent!.data as { error: string }).error).toBe("API failure");
  });
});
