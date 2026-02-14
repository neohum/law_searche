import type { SearchResult } from "@/types/legal";

export const SEARCH_RESULTS_CIVIL: SearchResult[] = [
  {
    id: "uuid-1",
    law_name: "민법",
    article_number: "제1조",
    article_title: "법원",
    content:
      "제1조 (법원) 민사에 관하여 법률에 규정이 없으면 관습법에 의하고 관습법이 없으면 조리에 의한다.",
    similarity: 0.92,
    rank_score: 0.85,
  },
  {
    id: "uuid-2",
    law_name: "민법",
    article_number: "제2조",
    article_title: "신의성실",
    content:
      "제2조 (신의성실) ① 권리의 행사와 의무의 이행은 신의에 좇아 성실히 하여야 한다.\n② 권리는 남용하지 못한다.",
    similarity: 0.88,
    rank_score: 0.82,
  },
];

export const SEARCH_RESULTS_HOUSING: SearchResult[] = [
  {
    id: "uuid-3",
    law_name: "주택임대차보호법",
    article_number: "제3조",
    article_title: "대항력 등",
    content:
      "제3조 (대항력 등) ① 임대차는 그 등기가 없는 경우에도 임차인이 주택의 인도와 주민등록을 마친 때에는 그 다음 날부터 제삼자에 대하여 효력이 생긴다.",
    similarity: 0.95,
    rank_score: 0.9,
  },
  {
    id: "uuid-4",
    law_name: "주택임대차보호법",
    article_number: "제3조의2",
    article_title: "보증금의 회수",
    content:
      "제3조의2 (보증금의 회수) ① 임차인이 임대차가 끝난 후 보증금을 돌려받지 못한 경우 임차주택의 환가대금에서 후순위권리자나 그 밖의 채권자보다 우선하여 보증금을 변제받을 수 있다.",
    similarity: 0.91,
    rank_score: 0.87,
  },
];

export const EMPTY_SEARCH_RESULTS: SearchResult[] = [];

export const SEARCH_RESULTS_MIXED: SearchResult[] = [
  ...SEARCH_RESULTS_CIVIL,
  ...SEARCH_RESULTS_HOUSING,
];

// RPC result rows (as returned from supabase.rpc)
export const RPC_RESULT_ROWS = [
  {
    id: "uuid-1",
    law_name: "민법",
    article_number: "제1조",
    article_title: "법원",
    content:
      "제1조 (법원) 민사에 관하여 법률에 규정이 없으면 관습법에 의하고 관습법이 없으면 조리에 의한다.",
    similarity: 0.92,
    rank_score: 0.85,
  },
  {
    id: "uuid-2",
    law_name: "민법",
    article_number: "제2조",
    article_title: "신의성실",
    content:
      "제2조 (신의성실) ① 권리의 행사와 의무의 이행은 신의에 좇아 성실히 하여야 한다.",
    similarity: 0.88,
    rank_score: 0.82,
  },
];
