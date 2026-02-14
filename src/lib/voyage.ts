import { VoyageAIClient } from "voyageai";

let client: VoyageAIClient | null = null;

function getVoyageClient(): VoyageAIClient {
  if (!client) {
    client = new VoyageAIClient({ apiKey: process.env.VOYAGE_API_KEY });
  }
  return client;
}

const MODEL = "voyage-law-2";
const BATCH_SIZE = 50;

export async function embedQuery(text: string): Promise<number[]> {
  const voyage = getVoyageClient();
  const result = await voyage.embed({
    input: text,
    model: MODEL,
    inputType: "query",
  });
  if (!result.data || result.data.length === 0) {
    throw new Error("Voyage API returned no embedding data");
  }
  return result.data[0].embedding as number[];
}

export async function embedDocuments(texts: string[]): Promise<number[][]> {
  const voyage = getVoyageClient();
  const embeddings: number[][] = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const result = await voyage.embed({
      input: batch,
      model: MODEL,
      inputType: "document",
    });
    if (!result.data) {
      throw new Error("Voyage API returned no embedding data for batch");
    }
    for (const item of result.data) {
      embeddings.push(item.embedding as number[]);
    }
  }

  return embeddings;
}
