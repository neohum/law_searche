export interface LegalArticle {
  id: string;
  law_name: string;
  article_number: string;
  article_title: string | null;
  content: string;
  enforcement_date: string | null;
  embedding?: number[];
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  verification?: VerificationResult;
  retrievedArticles?: SearchResult[];
}

export interface ArticleCitation {
  article_number: string;
  law_name: string;
}

export interface VerificationResult {
  status: "verified" | "partial" | "unverified" | "pending";
  cited_articles: ArticleCitation[];
  found_articles: ArticleCitation[];
  missing_articles: ArticleCitation[];
  details: string;
}

export interface SearchResult {
  id: string;
  law_name: string;
  article_number: string;
  article_title: string | null;
  content: string;
  similarity?: number;
  rank_score?: number;
}

export interface PipelineState {
  status: "idle" | "retrieving" | "analyzing" | "verifying" | "done" | "error";
  query: string;
  searchResults: SearchResult[];
  answer: string;
  verification: VerificationResult | null;
  error?: string;
}

export interface RetrieverOutput {
  search_query: string;
  keywords: string[];
  estimated_laws: string[];
}

export interface SSEEvent {
  type: "status" | "retriever_done" | "text" | "verification" | "done" | "error";
  data: string;
}
