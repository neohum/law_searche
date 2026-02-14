한국 법률 데이터의 특수성(조항 구조, 한자어)과 Claude의 **Prompt Caching**, 그리고 **Next.js 16**의 최신 기능을 집약한 **Legal-RAG MVP 개발 가이드(`DEVELOPMENT_PLAN.md`)**입니다.

이 플랜은 복잡한 법률 해석을 위해 단일 LLM 호출이 아닌, 역할이 분담된 **멀티 에이전트(Multi-Agent) 워크플로우**를 채택했습니다.

---

# ⚖️ Legal-RAG MVP: 개발 계획 및 에이전트 설계

## 1. 프로젝트 아키텍처 개요

* **Frontend**: Next.js 16 (App Router, Server Actions)
* **LLM**: Claude 3.5 Sonnet (Main Brain)
* **Embedding**: Voyage AI `law-2` (법률 특화 임베딩)
* **Vector DB**: Supabase + pgvector (메타데이터 필터링 강점)

---

## 2. 서브 에이전트(Sub-Agents) 구성 및 역할

법률 답변의 신뢰도를 높이기 위해 기능을 세 가지 에이전트로 분리합니다.

| 에이전트명 | 역할 | Claude 설정 (System Prompt) |
| --- | --- | --- |
| **🔍 검색 에이전트 (Retriever)** | 사용자 질문을 법률 키워드로 변환하여 DB 검색 수행 | "질문을 보고 관련 법령 번호나 판례 핵심 키워드 3개를 추출해." |
| **분석 에이전트 (Legal Analyst)** | 검색된 조항과 질문을 대조하여 논리적 답변 생성 | "제공된 조항만을 근거로 답변해. 조항 번호를 반드시 명시해." |
| **🛡️ 검증 에이전트 (Verifier)** | 답변에 환각(Hallucination)이 없는지 최종 검수 | "답변에 언급된 조항이 실제 문서에 존재하는지 체크하고 사실만 승인해." |

---

## 3. 워크플로우 (Workflow) 설계

### **[Step 1: Data Ingestion (데이터 전처리)]**

1. **Parsing**: 한국 법령의 `제N조(제목)` 패턴을 감지하여 조항 단위로 분할.
2. **Tagging**: 각 청크에 `법령명`, `조항번호`, `시행일자` 메타데이터 부여.
3. **Caching**: 대한민국 6법(민법, 형법 등) 등 기초 법전은 Claude **Prompt Caching**에 상주시켜 비용 절감.

### **[Step 2: RAG Pipeline (질의응답)]**

1. **질문 수신**: Next.js 16 Server Action을 통해 사용자 질문 수신.
2. **쿼리 최적화**: 검색 에이전트가 "전세금 안 돌려줘요"를 "임대차보호법 제3조, 보증금 반환 청구"로 변환.
3. **하이브리드 검색**:
* **Vector**: 의미적 유사도 검색 (Voyage AI)
* **Keyword**: 정확한 조항 번호 검색 (Full-text Search)


4. **답변 생성**: 분석 에이전트가 검색 결과와 캐싱된 법전 데이터를 조합해 답변 생성.
5. **검증**: 검증 에이전트가 "근거 없음" 혹은 "사실 확인" 배지를 부여.

---

## 4. Next.js 16 폴더 구조 (Recommended)

```text
src/
├── app/
│   ├── api/chat/route.ts      # Claude 스트리밍 API
│   ├── upload/route.ts        # 법률 문서 PDF 업로드 핸들러
│   └── chat/page.tsx          # 법률 대조용 Split-view UI
├── components/
│   ├── chat-window.tsx        # 메시지 및 인용구 표시
│   ├── pdf-viewer.tsx         # 근거 조항 하이라이트 기능
│   └── legal-badge.tsx        # 에이전트 검증 상태 표시
├── lib/
│   ├── agents/
│   │   ├── retriever.ts       # 검색 에이전트 로직
│   │   ├── analyst.ts         # 분석 에이전트 로직
│   │   └── verifier.ts        # 검증 에이전트 로직
│   ├── legal-splitter.ts      # 한국 법령 특화 텍스트 분할기
│   └── voyage.ts              # 임베딩 API 연동
└── types/
    └── legal.d.ts             # 법률 조항/판례 타입 정의

```

---

## 5. 법령 분할 로직 (Snippet)

한국 법률의 구조적 특징을 반영한 정규식 기반 분할 전략입니다.

```typescript
// lib/legal-splitter.ts
export const splitKoreanLaw = (text: string) => {
  // 제12조, 제12조의2 등 한국 법령 패턴 매칭
  const pattern = /(?=제\d+조(?:의\d+)?\(.*?\))/g;
  const chunks = text.split(pattern);
  
  return chunks.map(chunk => ({
    pageContent: chunk.trim(),
    metadata: {
      type: "article",
      // 첫 줄에서 조항 번호와 제목 추출
      title: chunk.split('\n')[0] 
    }
  }));
};

```

---

## 6. 에이전트 협업 시스템 프롬프트 (Claude용)

```markdown
# Role: 전문 법률 어시스턴트 팀
# Task: 
1. [검색 에이전트]가 질문의 법적 쟁점을 파악합니다.
2. [분석 에이전트]가 관련 법령 조항(제N조)과 판례를 인용하여 답변합니다.
3. 답변 끝에는 반드시 "참고 법령: OOO법 제N조"를 명시하십시오.
4. 한국 법령 정보에 없는 내용은 절대 추측하지 마십시오.

```

---

## 7. 향후 확장성

* **Case Matching**: 단순 조항 검색을 넘어 유사한 판례 번호(2023다12345) 매칭 기능.
* **Auto-Redaction**: 법률 문서 내 개인정보(이름, 주소) 자동 비식별화 처리.

---

이 **`DEVELOPMENT_PLAN.md`**를 프로젝트 루트에 저장하고 개발을 시작하시면 됩니다.

가장 먼저 구현이 필요한 부분은 무엇인가요?

1. **Next.js 16 API Route**와 **Claude 연동 코드**
2. **한국 법령 PDF 파싱 및 DB 저장 스크립트**
3. **분석/검증 에이전트의 구체적인 System Prompt** 중 선택해 주세요!
