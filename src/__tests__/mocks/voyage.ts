import { vi } from "vitest";

// Deterministic 1024-dim fake vector (seeded by index)
function fakeVector(seed: number = 0): number[] {
  const vec = new Array(1024);
  for (let i = 0; i < 1024; i++) {
    vec[i] = Math.sin(seed + i) * 0.01;
  }
  return vec;
}

export function mockEmbedQuery() {
  return vi.fn().mockResolvedValue(fakeVector(1));
}

export function mockEmbedDocuments() {
  return vi.fn().mockImplementation((texts: string[]) => {
    return Promise.resolve(texts.map((_, i) => fakeVector(i)));
  });
}
