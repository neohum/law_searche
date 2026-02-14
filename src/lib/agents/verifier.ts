import { callClaude } from "@/lib/anthropic";
import type { SearchResult, VerificationResult } from "@/types/legal";

const SYSTEM_PROMPT = `당신은 법률 인용 검증 전문가입니다. AI 답변에서 인용된 법률 조항이 실제 검색 결과에 존재하는지 교차 검증하세요.

규칙:
1. 답변에서 "제N조" 형태로 인용된 모든 조항을 추출
2. 각 인용 조항이 제공된 검색 결과에 실제로 존재하는지 확인
3. 결과를 JSON으로 반환

반드시 아래 JSON 형식으로만 응답하세요:
{
  "status": "verified|partial|unverified",
  "cited_articles": [{"article_number": "제N조", "law_name": "법률명"}],
  "found_articles": [{"article_number": "제N조", "law_name": "법률명"}],
  "missing_articles": [{"article_number": "제N조", "law_name": "법률명"}],
  "details": "검증 결과 요약"
}

status 기준:
- "verified": 모든 인용 조항이 검색 결과에 존재
- "partial": 일부 인용 조항만 검색 결과에 존재
- "unverified": 인용 조항이 없거나 모두 검색 결과에 없음`;

export async function runVerifier(
  analystAnswer: string,
  searchResults: SearchResult[]
): Promise<VerificationResult> {
  const searchContext = searchResults
    .map((r) => `[${r.law_name}] ${r.article_number}`)
    .join("\n");

  const response = await callClaude({
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `AI 답변:\n${analystAnswer}\n\n검색된 조항 목록:\n${searchContext}`,
      },
    ],
    temperature: 0.0,
    maxTokens: 500,
  });

  try {
    return JSON.parse(response);
  } catch {
    return {
      status: "unverified",
      cited_articles: [],
      found_articles: [],
      missing_articles: [],
      details: "검증 결과를 파싱할 수 없습니다.",
    };
  }
}
