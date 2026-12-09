import { GoogleGenAI } from "@google/genai";
import { parseModelResponse, validatePrompt, type ConversationTurn, type Source } from "@/lib/learn";

export const runtime = "nodejs";

const systemInstruction = `You are a patient Socratic tutor. Acknowledge the learner's input or gently evaluate their previous answer. Then give a crisp, surface-level introduction in 2–3 sentences without dumping the whole topic. End with exactly ONE thought-provoking guiding question. Return only valid JSON with this shape: {"socraticReply":"Markdown introduction followed by one guiding question","summaryBullets":["three short takeaways"],"definitions":[{"term":"Keyword","meaning":"One-sentence simple definition"}],"sources":[]}. Include exactly three short summary bullets and only useful definitions.`;

function conversationHistory(value: unknown): ConversationTurn[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 8) {
    throw new Error("Conversation history is invalid.");
  }

  return value.map((turn) => {
    if (
      typeof turn !== "object" ||
      turn === null ||
      !("role" in turn) ||
      !("content" in turn) ||
      (turn.role !== "user" && turn.role !== "tutor")
    ) {
      throw new Error("Conversation history is invalid.");
    }

    return { role: turn.role, content: validatePrompt(turn.content) };
  });
}

function extractGroundingSources(value: unknown): Source[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((chunk) => {
    if (
      typeof chunk !== "object" ||
      chunk === null ||
      !("web" in chunk) ||
      typeof chunk.web !== "object" ||
      chunk.web === null ||
      !("uri" in chunk.web) ||
      typeof chunk.web.uri !== "string"
    ) {
      return [];
    }

    const title =
      "title" in chunk.web && typeof chunk.web.title === "string"
        ? chunk.web.title
        : "Verified web source";
    try {
      const url = new URL(chunk.web.uri);
      if (url.protocol !== "https:") return [];
      return [{ title, url: url.href }];
    } catch {
      return [];
    }
  });
}

export async function POST(request: Request) {
  let prompt: string;
  let history: ConversationTurn[];

  try {
    const body: unknown = await request.json();
    if (typeof body !== "object" || body === null || !("prompt" in body)) {
      throw new Error("Enter a question or concept to get started.");
    }
    prompt = validatePrompt(body.prompt);
    history = "history" in body ? conversationHistory(body.history) : [];
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "The request is invalid." },
      { status: 400 },
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "The learning service is not configured. Add GEMINI_API_KEY on the server." },
      { status: 503 },
    );
  }

  try {
    const client = new GoogleGenAI({ apiKey });
    const conversation = [
      ...history.map(({ role, content }) => `${role === "user" ? "Learner" : "Tutor"}: ${content}`),
      `Learner: ${prompt}`,
    ].join("\n");
    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: conversation,
      config: {
        systemInstruction,
        tools: [{ googleSearch: {} }],
      },
    });
    const candidate = response.candidates?.[0];
    const groundingChunks = candidate?.groundingMetadata?.groundingChunks;
    const result = parseModelResponse(
      response.text ?? "",
      extractGroundingSources(groundingChunks),
    );

    return Response.json(result);
  } catch {
    return Response.json(
      { error: "We couldn’t reach the learning service. Please try again." },
      { status: 502 },
    );
  }
}
