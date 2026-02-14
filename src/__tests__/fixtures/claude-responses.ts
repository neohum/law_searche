// Retriever agent response (valid JSON)
export const RETRIEVER_RESPONSE_VALID = JSON.stringify({
  search_query: "임대차 보증금 반환 청구",
  keywords: ["임대차", "보증금", "반환", "청구"],
  estimated_laws: ["주택임대차보호법", "민법"],
});

// Retriever response with no keywords
export const RETRIEVER_RESPONSE_NO_KEYWORDS = JSON.stringify({
  search_query: "신의칙 위반",
  keywords: [],
  estimated_laws: ["민법"],
});

// Malformed retriever response (not valid JSON)
export const RETRIEVER_RESPONSE_MALFORMED =
  "임대차 관련 법률을 찾아보겠습니다. 관련 키워드는...";

// Verifier response: fully verified
export const VERIFIER_RESPONSE_VERIFIED = JSON.stringify({
  status: "verified",
  cited_articles: [
    { article_number: "제3조", law_name: "주택임대차보호법" },
    { article_number: "제3조의2", law_name: "주택임대차보호법" },
  ],
  found_articles: [
    { article_number: "제3조", law_name: "주택임대차보호법" },
    { article_number: "제3조의2", law_name: "주택임대차보호법" },
  ],
  missing_articles: [],
  details: "모든 인용 조항이 검색 결과에서 확인되었습니다.",
});

// Verifier response: partial
export const VERIFIER_RESPONSE_PARTIAL = JSON.stringify({
  status: "partial",
  cited_articles: [
    { article_number: "제3조", law_name: "주택임대차보호법" },
    { article_number: "제5조", law_name: "주택임대차보호법" },
  ],
  found_articles: [
    { article_number: "제3조", law_name: "주택임대차보호법" },
  ],
  missing_articles: [
    { article_number: "제5조", law_name: "주택임대차보호법" },
  ],
  details: "제5조는 검색 결과에서 찾을 수 없습니다.",
});

// Verifier response: unverified
export const VERIFIER_RESPONSE_UNVERIFIED = JSON.stringify({
  status: "unverified",
  cited_articles: [
    { article_number: "제99조", law_name: "민법" },
  ],
  found_articles: [],
  missing_articles: [
    { article_number: "제99조", law_name: "민법" },
  ],
  details: "인용된 조항이 검색 결과에 존재하지 않습니다.",
});

// Verifier malformed response
export const VERIFIER_RESPONSE_MALFORMED =
  "검증 결과를 정리하면, 일부 조항이 확인되지 않았습니다.";

// Analyst streaming chunks
export const ANALYST_CHUNKS = [
  "주택임대차보호법에 따르면, ",
  "임차인은 주택의 인도와 주민등록을 마친 때에는 ",
  "그 다음 날부터 제삼자에 대하여 효력이 생깁니다 ",
  "(제3조 제1항).\n\n",
  "또한 보증금 반환과 관련하여, ",
  "제3조의2에 따라 임차인은 임차주택의 환가대금에서 ",
  "우선하여 보증금을 변제받을 수 있습니다.\n\n",
  "**참고 법령**\n",
  "- 주택임대차보호법 제3조 (대항력 등)\n",
  "- 주택임대차보호법 제3조의2 (보증금의 회수)",
];

export const ANALYST_FULL_ANSWER = ANALYST_CHUNKS.join("");

// Analyst answer with no citations
export const ANALYST_NO_CITATIONS =
  "해당 질문에 대한 충분한 법률 조항을 찾지 못했습니다.";
