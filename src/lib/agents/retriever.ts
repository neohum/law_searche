import { callClaude } from "@/lib/anthropic";
import { embedQuery } from "@/lib/voyage";
import { getSupabase } from "@/lib/supabase";
import type { RetrieverOutput, SearchResult } from "@/types/legal";

const SYSTEM_PROMPT = `당신은 한국 법률 검색 전문가입니다. 사용자의 일상적인 한국어 질문을 법률 검색에 적합한 형태로 변환하세요.

규칙:
1. 구어체 질문을 법률 키워드로 변환
2. 관련될 수 있는 법률명을 추정
3. 검색에 사용할 쿼리를 생성

반드시 아래 JSON 형식으로만 응답하세요:
{
  "search_query": "벡터 검색에 사용할 자연어 쿼리",
  "keywords": ["키워드1", "키워드2"],
  "estimated_laws": ["관련 법률명1", "관련 법률명2"]
}`;

export async function runRetriever(
  userQuery: string
): Promise<{ output: RetrieverOutput; results: SearchResult[] }> {
  // Step 1: Convert user query to legal search terms
  const response = await callClaude({
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userQuery }],
    temperature: 0.1,
    maxTokens: 300,
  });

  let retrieverOutput: RetrieverOutput;
  try {
    retrieverOutput = JSON.parse(response);
  } catch {
    // Fallback: use original query
    retrieverOutput = {
      search_query: userQuery,
      keywords: [],
      estimated_laws: [],
    };
  }

  // Step 2: Embed the search query
  const queryEmbedding = await embedQuery(retrieverOutput.search_query);

  // Step 3: Run hybrid search
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc("hybrid_search", {
    query_text: retrieverOutput.keywords.length > 0
      ? retrieverOutput.keywords.join(" ")
      : retrieverOutput.search_query,
    query_embedding: JSON.stringify(queryEmbedding),
    match_count: 10,
    keyword_weight: 0.5,
    vector_weight: 0.5,
  });

  if (error) {
    console.error("Hybrid search error:", error);
    return { output: retrieverOutput, results: [] };
  }

  const results: SearchResult[] = (data || []).map(
    (row: {
      id: string;
      law_name: string;
      article_number: string;
      article_title: string | null;
      content: string;
      similarity: number;
      rank_score: number;
    }) => ({
      id: row.id,
      law_name: row.law_name,
      article_number: row.article_number,
      article_title: row.article_title,
      content: row.content,
      similarity: row.similarity,
      rank_score: row.rank_score,
    })
  );

  return { output: retrieverOutput, results };
}
