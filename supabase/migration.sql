-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
-- PGroonga for Korean full-text search (install if available)
-- CREATE EXTENSION IF NOT EXISTS pgroonga;

-- Legal articles table
CREATE TABLE IF NOT EXISTS legal_articles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  law_name TEXT NOT NULL,
  article_number TEXT NOT NULL,
  article_title TEXT,
  content TEXT NOT NULL,
  enforcement_date DATE,
  embedding VECTOR(1024),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (law_name, article_number)
);

-- HNSW index for fast vector similarity search (cosine distance)
CREATE INDEX IF NOT EXISTS legal_articles_embedding_idx
  ON legal_articles USING hnsw (embedding vector_cosine_ops);

-- Full-text search index (basic - works without PGroonga)
CREATE INDEX IF NOT EXISTS legal_articles_content_trgm_idx
  ON legal_articles USING gin (content gin_trgm_ops);

-- If PGroonga is available, use these instead of the trgm index above:
-- DROP INDEX IF EXISTS legal_articles_content_trgm_idx;
-- CREATE INDEX legal_articles_pgroonga_content_idx ON legal_articles USING pgroonga (content);
-- CREATE INDEX legal_articles_pgroonga_article_idx ON legal_articles USING pgroonga (article_number);

-- Text search index for article number lookups
CREATE INDEX IF NOT EXISTS legal_articles_article_number_idx
  ON legal_articles (article_number);

CREATE INDEX IF NOT EXISTS legal_articles_law_name_idx
  ON legal_articles (law_name);

-- Hybrid search function using RRF (Reciprocal Rank Fusion)
-- Combines keyword search + vector similarity
CREATE OR REPLACE FUNCTION hybrid_search(
  query_text TEXT,
  query_embedding VECTOR(1024),
  match_count INT DEFAULT 10,
  keyword_weight FLOAT DEFAULT 0.5,
  vector_weight FLOAT DEFAULT 0.5
)
RETURNS TABLE (
  id UUID,
  law_name TEXT,
  article_number TEXT,
  article_title TEXT,
  content TEXT,
  similarity FLOAT,
  rank_score FLOAT
)
LANGUAGE plpgsql
AS $$
DECLARE
  rrf_k INT := 60; -- RRF constant
BEGIN
  RETURN QUERY
  WITH keyword_results AS (
    SELECT
      la.id,
      ROW_NUMBER() OVER (ORDER BY ts_rank(
        to_tsvector('simple', la.content),
        plainto_tsquery('simple', query_text)
      ) DESC) AS keyword_rank
    FROM legal_articles la
    WHERE to_tsvector('simple', la.content) @@ plainto_tsquery('simple', query_text)
       OR la.article_number ILIKE '%' || query_text || '%'
       OR la.content ILIKE '%' || query_text || '%'
    LIMIT match_count * 2
  ),
  vector_results AS (
    SELECT
      la.id,
      1 - (la.embedding <=> query_embedding) AS cosine_similarity,
      ROW_NUMBER() OVER (ORDER BY la.embedding <=> query_embedding) AS vector_rank
    FROM legal_articles la
    WHERE la.embedding IS NOT NULL
    LIMIT match_count * 2
  ),
  combined AS (
    SELECT
      COALESCE(kr.id, vr.id) AS combined_id,
      COALESCE(keyword_weight / (rrf_k + kr.keyword_rank), 0) +
      COALESCE(vector_weight / (rrf_k + vr.vector_rank), 0) AS rrf_score,
      COALESCE(vr.cosine_similarity, 0) AS sim
    FROM keyword_results kr
    FULL OUTER JOIN vector_results vr ON kr.id = vr.id
  )
  SELECT
    la.id,
    la.law_name,
    la.article_number,
    la.article_title,
    la.content,
    c.sim::FLOAT AS similarity,
    c.rrf_score::FLOAT AS rank_score
  FROM combined c
  JOIN legal_articles la ON la.id = c.combined_id
  ORDER BY c.rrf_score DESC
  LIMIT match_count;
END;
$$;
