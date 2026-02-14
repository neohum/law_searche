# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Legal-RAG MVP: A Korean law search and Q&A system using a multi-agent workflow. Users ask legal questions in natural Korean; the system retrieves relevant statutes, generates grounded answers with article citations, and verifies against hallucination.

## Tech Stack

- **Frontend**: Next.js 16 (App Router, Server Actions)
- **LLM**: Claude 3.5 Sonnet (via Prompt Caching for core statutes)
- **Embedding**: Voyage AI `law-2` (legal-domain-specialized)
- **Vector DB**: Supabase + pgvector (metadata filtering + full-text search)

## Architecture: Multi-Agent Pipeline

Three sub-agents process each query sequentially:

1. **Retriever Agent** (`lib/agents/retriever.ts`) — Converts colloquial Korean questions into legal keywords/article references, then runs hybrid search (vector similarity via Voyage AI + keyword full-text search).
2. **Legal Analyst Agent** (`lib/agents/analyst.ts`) — Generates answers citing only retrieved articles. Must include `제N조` references.
3. **Verifier Agent** (`lib/agents/verifier.ts`) — Cross-checks that every cited article actually exists in the retrieved documents. Emits a verified/unverified badge.

## Korean Legal Text Handling

- Statutes are split per-article using the pattern `제\d+조(의\d+)?` (e.g., 제12조, 제12조의2).
- Each chunk carries metadata: law name, article number, enforcement date.
- The six foundational codes (민법, 형법, etc.) are kept in Claude Prompt Cache to reduce cost.

## Key Conventions

- All legal answers must cite specific article numbers — never speculate beyond retrieved content.
- Language: UI and legal content are in Korean. Code (variables, comments in source) should be in English.
