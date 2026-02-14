import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock pdf-parse with a class
const mockGetText = vi.fn();
vi.mock("pdf-parse", () => {
  return {
    PDFParse: class MockPDFParse {
      constructor() {
        // constructor accepts { data: Buffer }
      }
      getText() {
        return mockGetText();
      }
    },
  };
});

// Mock voyage
const embedDocumentsMock = vi.fn();
vi.mock("@/lib/voyage", () => ({
  embedDocuments: (...args: unknown[]) => embedDocumentsMock(...args),
}));

// Mock supabase
const upsertMock = vi.fn();
const fromMock = vi.fn().mockReturnValue({ upsert: upsertMock });
vi.mock("@/lib/supabase", () => ({
  getSupabaseAdmin: () => ({ from: (...args: unknown[]) => fromMock(...args) }),
}));

// Mock NextRequest/NextResponse
vi.mock("next/server", () => ({
  NextRequest: class {
    private _formData: FormData;
    constructor(_url: string, init?: { method?: string; body?: FormData }) {
      this._formData = init?.body || new FormData();
    }
    async formData() {
      return this._formData;
    }
  },
  NextResponse: {
    json: (data: unknown, init?: { status?: number }) => {
      return new Response(JSON.stringify(data), {
        status: init?.status || 200,
        headers: { "Content-Type": "application/json" },
      });
    },
  },
}));

import { POST } from "@/app/api/upload/route";
import { NextRequest } from "next/server";

function createUploadRequest(
  fields: Record<string, string | File | null>
): NextRequest {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value !== null) formData.append(key, value);
  }
  return new NextRequest("http://localhost/api/upload", {
    method: "POST",
    body: formData,
  });
}

function createPDFFile(content: string = "dummy"): File {
  return new File([content], "test.pdf", { type: "application/pdf" });
}

describe("POST /api/upload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetText.mockResolvedValue({
      text: `제1조 (목적) 이 법은 주택의 임대차에 관하여 민법에 대한 특례를 규정함으로써 국민의 주거생활의 안정을 보장함을 목적으로 한다.
제2조 (적용범위) 이 법은 주거용 건물의 전부 또는 일부의 임대차에 관하여 적용한다. 그 임차주택의 일부가 주거 외의 목적으로 사용되는 경우에도 또한 같다.`,
    });
    embedDocumentsMock.mockResolvedValue([
      new Array(1024).fill(0.01),
      new Array(1024).fill(0.02),
    ]);
    upsertMock.mockResolvedValue({ error: null });
  });

  it("returns 400 when file is missing", async () => {
    const request = createUploadRequest({
      lawName: "테스트법",
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toContain("required");
  });

  it("returns 400 when lawName is missing", async () => {
    const request = createUploadRequest({
      file: createPDFFile(),
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it("returns 400 when PDF contains no text", async () => {
    mockGetText.mockResolvedValue({ text: "   " });
    const request = createUploadRequest({
      file: createPDFFile(),
      lawName: "테스트법",
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toContain("no text");
  });

  it("returns 400 when no articles found in PDF", async () => {
    mockGetText.mockResolvedValue({
      text: "이것은 법률 조문이 없는 일반 텍스트입니다. 충분히 긴 문자열이어야 합니다.",
    });
    const request = createUploadRequest({
      file: createPDFFile(),
      lawName: "테스트법",
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toContain("No legal articles");
  });

  it("processes PDF and returns article count on success", async () => {
    const request = createUploadRequest({
      file: createPDFFile(),
      lawName: "주택임대차보호법",
    });
    const response = await POST(request);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.articleCount).toBe(2);
    expect(body.lawName).toBe("주택임대차보호법");
    expect(body.articles).toHaveLength(2);
  });

  it("calls embedDocuments with article contents", async () => {
    const request = createUploadRequest({
      file: createPDFFile(),
      lawName: "테스트법",
    });
    await POST(request);
    expect(embedDocumentsMock).toHaveBeenCalledOnce();
    const contents = embedDocumentsMock.mock.calls[0][0];
    expect(contents).toHaveLength(2);
    expect(contents[0]).toContain("제1조");
  });

  it("upserts to Supabase with correct onConflict", async () => {
    const request = createUploadRequest({
      file: createPDFFile(),
      lawName: "테스트법",
      enforcementDate: "2024-01-01",
    });
    await POST(request);
    expect(fromMock).toHaveBeenCalledWith("legal_articles");
    expect(upsertMock).toHaveBeenCalledOnce();
    const [rows, options] = upsertMock.mock.calls[0];
    expect(rows).toHaveLength(2);
    expect(rows[0].law_name).toBe("테스트법");
    expect(rows[0].enforcement_date).toBe("2024-01-01");
    expect(options.onConflict).toBe("law_name,article_number");
  });

  it("returns 500 on Supabase upsert error", async () => {
    upsertMock.mockResolvedValue({
      error: { message: "duplicate key violation" },
    });
    const request = createUploadRequest({
      file: createPDFFile(),
      lawName: "테스트법",
    });
    const response = await POST(request);
    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body.error).toContain("Database error");
  });
});
