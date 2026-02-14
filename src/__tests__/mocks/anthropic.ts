import { vi } from "vitest";

export function mockCallClaude(responseText: string) {
  return vi.fn().mockResolvedValue(responseText);
}

export function mockStreamClaude(textChunks: string[]) {
  return vi.fn().mockReturnValue(createMockStream(textChunks));
}

export function createMockStream(textChunks: string[]) {
  const listeners: Record<string, ((...args: unknown[]) => void)[]> = {};

  return {
    on(event: string, cb: (...args: unknown[]) => void) {
      if (!listeners[event]) listeners[event] = [];
      listeners[event].push(cb);
      return this;
    },
    async finalMessage() {
      // Emit all text chunks to registered listeners
      for (const chunk of textChunks) {
        for (const cb of listeners["text"] || []) {
          cb(chunk);
        }
      }
      return {
        id: "msg_test",
        type: "message",
        role: "assistant",
        content: [{ type: "text", text: textChunks.join("") }],
        model: "claude-sonnet-4-20250514",
        stop_reason: "end_turn",
        usage: { input_tokens: 100, output_tokens: 50 },
      };
    },
  };
}
