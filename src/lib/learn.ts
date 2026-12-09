export interface Source {
  title: string;
  url: string;
}

export interface Definition {
  term: string;
  meaning: string;
}

export interface LearnResponse {
  socraticReply: string;
  summaryBullets: string[];
  definitions: Definition[];
  sources: Source[];
}

export interface ConversationTurn {
  role: "user" | "tutor";
  content: string;
}

const fallbackBullets = [
  "The topic was introduced at a high level.",
  "New ideas can be explored one step at a time.",
  "Use the guiding question to continue learning.",
];

export function validatePrompt(input: unknown): string {
  if (typeof input !== "string") {
    throw new Error("Enter a question or concept to get started.");
  }

  if ([...input].length > 1000) {
    throw new Error("Your prompt must be 1,000 characters or fewer.");
  }

  const prompt = input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();

  if (!prompt) {
    throw new Error("Enter a question or concept to get started.");
  }

  return prompt;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : undefined;
}

function parseSources(value: unknown): Source[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    const source = asRecord(item);
    if (typeof source?.url !== "string" || typeof source.title !== "string") {
      return [];
    }

    try {
      const url = new URL(source.url);
      if (url.protocol !== "https:") return [];
      return [{ title: source.title.trim() || url.hostname, url: url.href }];
    } catch {
      return [];
    }
  });
}

export function parseModelResponse(
  raw: string,
  groundedSources: Source[] = [],
): LearnResponse {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .replace(/^\s*<json>\s*/i, "")
    .replace(/\s*<\/json>\s*$/i, "")
    .trim();

  let parsed: Record<string, unknown> | undefined;
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  for (const candidate of [cleaned, jsonMatch?.[0]]) {
    if (!candidate) continue;
    try {
      parsed = asRecord(JSON.parse(candidate));
      if (parsed) break;
    } catch {
      continue;
    }
  }

  const reply =
    typeof parsed?.socraticReply === "string" && parsed.socraticReply.trim()
      ? parsed.socraticReply.trim()
      : cleaned || "Let’s explore this idea together. What would you like to understand first?";
  const bullets = Array.isArray(parsed?.summaryBullets)
    ? parsed.summaryBullets.filter(
        (item): item is string => typeof item === "string" && item.trim().length > 0,
      )
    : [];
  const definitions = Array.isArray(parsed?.definitions)
    ? parsed.definitions.flatMap((item) => {
        const definition = asRecord(item);
        if (
          typeof definition?.term !== "string" ||
          typeof definition.meaning !== "string" ||
          !definition.term.trim() ||
          !definition.meaning.trim()
        ) {
          return [];
        }
        return [
          {
            term: definition.term.trim(),
            meaning: definition.meaning.trim(),
          },
        ];
      })
    : [];
  const sources = parseSources(groundedSources);
  const uniqueSources = new Map<string, Source>();
  for (const source of sources) {
    if (!uniqueSources.has(source.url)) uniqueSources.set(source.url, source);
  }

  return {
    socraticReply: reply,
    summaryBullets: bullets.slice(0, 3).length
      ? bullets.slice(0, 3)
      : fallbackBullets,
    definitions,
    sources: [...uniqueSources.values()].slice(0, 8),
  };
}
