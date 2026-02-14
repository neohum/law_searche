import { streamClaude } from "@/lib/anthropic";
import type { SearchResult } from "@/types/legal";

const SYSTEM_PROMPT = `당신은 한국 법률 분석 전문 AI입니다. 제공된 법률 조항만을 근거로 사용자의 질문에 답변하세요.

규칙:
1. 반드시 제공된 검색 결과에 포함된 조항만 인용하세요
2. 조항 인용 시 반드시 "제N조" 형식을 사용하세요 (예: 제12조, 제5조의2)
3. 검색 결과에 없는 내용은 추측하지 마세요
4. 답변 마지막에 "참고 법령" 섹션을 추가하여 인용한 조항을 나열하세요
5. 검색 결과가 불충분하면 솔직히 "해당 질문에 대한 충분한 법률 조항을 찾지 못했습니다"라고 답변하세요

답변 형식:
[질문에 대한 상세한 법률 분석 답변]

**참고 법령**
- [법률명] 제N조 (조항 제목)
- ...

**전문 상담 안내**
더 자세한 법률 상담이 필요하시면 test사무소로 연락해주세요.
- 이메일: neohum77@gmail.com
- 전화: 010-2048-6129`;

function buildContext(results: SearchResult[]): string {
  if (results.length === 0) {
    return "검색된 법률 조항이 없습니다.";
  }

  return results
    .map(
      (r) =>
        `[${r.law_name}] ${r.article_number}${r.article_title ? ` (${r.article_title})` : ""}\n${r.content}`
    )
    .join("\n\n---\n\n");
}

export function runAnalyst(userQuery: string, searchResults: SearchResult[]) {
  const context = buildContext(searchResults);

  const messages = [
    {
      role: "user" as const,
      content: `검색된 법률 조항:\n\n${context}\n\n---\n\n사용자 질문: ${userQuery}`,
    },
  ];

  return streamClaude({
    system: SYSTEM_PROMPT,
    messages,
    temperature: 0.3,
    maxTokens: 4096,
    cacheSystem: true,
  });
}
