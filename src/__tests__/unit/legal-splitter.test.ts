import { describe, it, expect } from "vitest";
import { splitKoreanLaw } from "@/lib/legal-splitter";
import {
  CIVIL_LAW_SAMPLE,
  HOUSING_LEASE_SAMPLE,
  NO_TITLE_ARTICLE,
  NO_ARTICLES_TEXT,
  PREAMBLE_THEN_ARTICLES,
  HIGH_ARTICLE_NUMBER,
  SINGLE_ARTICLE,
  SHORT_ARTICLE_TEXT,
} from "../fixtures/korean-law-texts";

describe("splitKoreanLaw", () => {
  it("parses standard multi-article text (민법 제1~3조)", () => {
    const result = splitKoreanLaw(CIVIL_LAW_SAMPLE, "민법");
    expect(result).toHaveLength(3);
    expect(result[0].article_number).toBe("제1조");
    expect(result[0].article_title).toBe("법원");
    expect(result[0].law_name).toBe("민법");
    expect(result[1].article_number).toBe("제2조");
    expect(result[1].article_title).toBe("신의성실");
    expect(result[2].article_number).toBe("제3조");
    expect(result[2].article_title).toBe("권리능력의 존속기간");
  });

  it("parses sub-article patterns (제3조의2, 제3조의3)", () => {
    const result = splitKoreanLaw(HOUSING_LEASE_SAMPLE, "주택임대차보호법");
    expect(result).toHaveLength(3);
    expect(result[0].article_number).toBe("제3조");
    expect(result[1].article_number).toBe("제3조의2");
    expect(result[1].article_title).toBe("보증금의 회수");
    expect(result[2].article_number).toBe("제3조의3");
    expect(result[2].article_title).toBe("보증금 중 일정액의 보호");
  });

  it("handles articles without parenthesized titles", () => {
    const result = splitKoreanLaw(NO_TITLE_ARTICLE, "주택임대차보호법");
    expect(result).toHaveLength(2);
    expect(result[0].article_number).toBe("제1조");
    expect(result[0].article_title).toBeNull();
    expect(result[1].article_number).toBe("제2조");
    expect(result[1].article_title).toBeNull();
  });

  it("returns empty array when no 제N조 patterns found", () => {
    const result = splitKoreanLaw(NO_ARTICLES_TEXT, "헌법");
    expect(result).toHaveLength(0);
  });

  it("skips preamble text before first article", () => {
    const result = splitKoreanLaw(PREAMBLE_THEN_ARTICLES, "민법");
    expect(result).toHaveLength(2);
    expect(result[0].article_number).toBe("제1조");
    // Preamble should not appear in any article content
    for (const article of result) {
      expect(article.content).not.toContain("시행 2024");
    }
  });

  it("handles high article numbers (제999조, 제999조의2)", () => {
    const result = splitKoreanLaw(HIGH_ARTICLE_NUMBER, "민법");
    expect(result).toHaveLength(2);
    expect(result[0].article_number).toBe("제999조");
    expect(result[1].article_number).toBe("제999조의2");
  });

  it("returns empty array for empty input", () => {
    const result = splitKoreanLaw("", "민법");
    expect(result).toHaveLength(0);
  });

  it("returns empty array for whitespace-only input", () => {
    const result = splitKoreanLaw("   \n\n  \t  ", "민법");
    expect(result).toHaveLength(0);
  });

  it("assigns law_name to all parsed articles", () => {
    const result = splitKoreanLaw(CIVIL_LAW_SAMPLE, "테스트법");
    for (const article of result) {
      expect(article.law_name).toBe("테스트법");
    }
  });

  it("preserves full article content in content field", () => {
    const result = splitKoreanLaw(CIVIL_LAW_SAMPLE, "민법");
    const article2 = result.find((a) => a.article_number === "제2조");
    expect(article2).toBeDefined();
    expect(article2!.content).toContain("권리는 남용하지 못한다");
  });

  it("handles single article correctly", () => {
    const result = splitKoreanLaw(SINGLE_ARTICLE, "민법");
    expect(result).toHaveLength(1);
    expect(result[0].article_number).toBe("제100조");
    expect(result[0].article_title).toBe("부동산, 동산");
  });

  it("skips very short chunks (< 10 chars)", () => {
    const result = splitKoreanLaw(SHORT_ARTICLE_TEXT, "민법");
    expect(result).toHaveLength(0);
  });

  it("correctly handles Korean encoding in content", () => {
    const result = splitKoreanLaw(HOUSING_LEASE_SAMPLE, "주택임대차보호법");
    const article = result[0];
    expect(article.content).toContain("임차인이 주택의 인도와 주민등록을 마친 때");
    expect(article.content).toContain("제삼자에 대하여 효력이 생긴다");
  });
});
