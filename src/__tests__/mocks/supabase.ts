import { vi } from "vitest";

interface MockSupabaseOptions {
  rpcResult?: { data: unknown; error: null } | { data: null; error: { message: string } };
  upsertResult?: { error: null } | { error: { message: string } };
  selectResult?: { data: unknown[]; error: null } | { data: null; error: { message: string } };
}

export function createMockSupabase(options: MockSupabaseOptions = {}) {
  const {
    rpcResult = { data: [], error: null },
    upsertResult = { error: null },
    selectResult = { data: [], error: null },
  } = options;

  const upsertMock = vi.fn().mockResolvedValue(upsertResult);
  const fromMock = vi.fn().mockReturnValue({
    upsert: upsertMock,
    select: vi.fn().mockResolvedValue(selectResult),
  });
  const rpcMock = vi.fn().mockResolvedValue(rpcResult);

  return {
    client: {
      rpc: rpcMock,
      from: fromMock,
    },
    mocks: { rpc: rpcMock, from: fromMock, upsert: upsertMock },
  };
}

export function mockGetSupabase(mockClient: ReturnType<typeof createMockSupabase>["client"]) {
  return vi.fn().mockReturnValue(mockClient);
}
