import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | null = null;

export function getAnthropicClient(): Anthropic {
  if (!client) {
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return client;
}

interface CallClaudeOptions {
  system: string;
  messages: Anthropic.MessageParam[];
  temperature?: number;
  maxTokens?: number;
  cacheSystem?: boolean;
}

export async function callClaude({
  system,
  messages,
  temperature = 0.3,
  maxTokens = 1024,
  cacheSystem = false,
}: CallClaudeOptions): Promise<string> {
  const anthropic = getAnthropicClient();

  const systemParam: Anthropic.TextBlockParam[] = [
    {
      type: "text" as const,
      text: system,
      ...(cacheSystem ? { cache_control: { type: "ephemeral" as const } } : {}),
    },
  ];

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: maxTokens,
    temperature,
    system: systemParam,
    messages,
  });

  const textBlock = response.content.find((b) => b.type === "text");
  return textBlock?.text ?? "";
}

export function streamClaude({
  system,
  messages,
  temperature = 0.3,
  maxTokens = 4096,
  cacheSystem = false,
}: CallClaudeOptions) {
  const anthropic = getAnthropicClient();

  const systemParam: Anthropic.TextBlockParam[] = [
    {
      type: "text" as const,
      text: system,
      ...(cacheSystem ? { cache_control: { type: "ephemeral" as const } } : {}),
    },
  ];

  return anthropic.messages.stream({
    model: "claude-sonnet-4-20250514",
    max_tokens: maxTokens,
    temperature,
    system: systemParam,
    messages,
  });
}
