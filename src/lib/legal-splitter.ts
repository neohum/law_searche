export interface SplitArticle {
  law_name: string;
  article_number: string;
  article_title: string | null;
  content: string;
}

const ARTICLE_PATTERN = /(?=제\d+조(?:의\d+)?\s*(?:\(.*?\))?)/g;
const ARTICLE_HEADER = /^(제\d+조(?:의\d+)?)\s*(?:\((.*?)\))?\s*/;

export function splitKoreanLaw(
  text: string,
  lawName: string
): SplitArticle[] {
  const chunks = text.split(ARTICLE_PATTERN).filter((c) => c.trim());
  const articles: SplitArticle[] = [];

  for (const chunk of chunks) {
    const match = chunk.match(ARTICLE_HEADER);
    if (!match) continue;

    const articleNumber = match[1];
    const articleTitle = match[2] || null;
    const content = chunk.trim();

    // Skip very short chunks (likely parsing artifacts)
    if (content.length < 10) continue;

    articles.push({
      law_name: lawName,
      article_number: articleNumber,
      article_title: articleTitle,
      content,
    });
  }

  return articles;
}
