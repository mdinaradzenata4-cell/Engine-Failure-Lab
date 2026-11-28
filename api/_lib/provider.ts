// ALL Google Gemini-specific code lives in this one file (REST, no SDK).
// To switch AI provider, replace this file with one that exports the same
// runAgent(), ProviderError and ChatMessage. Nothing else needs to change.
//
// Docs checked 2026-11-28: generateContent REST reference and the models page
// (gemini-3.5-flash-lite: stable, free tier, supports function calling).
import type { JsonSchema, Tool } from './tools.js';

export type ProviderErrorCode = 'missing_key' | 'auth' | 'rate_limit' | 'unavailable' | 'config' | 'no_answer';

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  constructor(code: ProviderErrorCode, detail?: string) {
    super(detail ?? code);
    this.code = code;
  }
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface AgentResult {
  text: string;
  toolsUsed: string[];
}

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const TIMEOUT_MS = 25_000;

interface Part {
  text?: string;
  thought?: boolean;
  thoughtSignature?: string;
  functionCall?: { name: string; args?: Record<string, unknown>; id?: string };
}
interface Content {
  role: 'user' | 'model';
  parts: Part[];
}
interface GeminiResponse {
  candidates?: { content?: Content; finishReason?: string }[];
}

/** Gemini's function schemas use OpenAPI-style upper-case types (STRING, OBJECT, ...). */
function toGeminiSchema(s: JsonSchema): Record<string, unknown> {
  const out: Record<string, unknown> = { type: s.type.toUpperCase() };
  if (s.description) out.description = s.description;
  if (s.properties) {
    out.properties = Object.fromEntries(Object.entries(s.properties).map(([k, v]) => [k, toGeminiSchema(v)]));
  }
  if (s.required) out.required = s.required;
  return out;
}

function classify(status: number, body: string): ProviderErrorCode {
  if (status === 429) return 'rate_limit';
  if (status === 401 || status === 403) return 'auth';
  if (status === 400 && /api[ _-]?key/i.test(body)) return 'auth'; // e.g. API_KEY_INVALID
  if (status >= 500) return 'unavailable';
  return 'config'; // e.g. unknown model (404) or a request shape the API rejects (400)
}

async function callGemini(model: string, apiKey: string, body: unknown): Promise<GeminiResponse> {
  for (let attempt = 1; ; attempt++) {
    let res: Response;
    try {
      res = await fetch(`${BASE_URL}/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      if (attempt < 2) continue; // one quick retry for network hiccups / timeouts
      throw new ProviderError('unavailable', `network: ${(err as Error).message}`);
    }
    if (res.ok) return (await res.json()) as GeminiResponse;
    const text = await res.text().catch(() => '');
    // One retry after a short pause for temporary server errors (not for 429: free quota needs time).
    if (res.status >= 500 && attempt < 2) {
      await new Promise((r) => setTimeout(r, 800));
      continue;
    }
    throw new ProviderError(classify(res.status, text), `HTTP ${res.status}: ${text.slice(0, 400)}`);
  }
}

/**
 * Tool-calling loop: send the conversation, run any requested tools, send the
 * results back, repeat until the model answers in text (max `maxToolRounds`).
 */
export async function runAgent(opts: {
  system: string;
  messages: ChatMessage[];
  tools: Tool[];
  maxToolRounds?: number;
}): Promise<AgentResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new ProviderError('missing_key');
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const maxRounds = opts.maxToolRounds ?? 5;

  const contents: Content[] = opts.messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.text }],
  }));
  const functionDeclarations = opts.tools.map((t) => ({
    name: t.name,
    description: t.description,
    parameters: toGeminiSchema(t.parameters),
  }));
  const toolsUsed: string[] = [];

  for (let round = 0; round <= maxRounds; round++) {
    const lastRound = round === maxRounds; // force a text answer on the last round
    const data = await callGemini(model, apiKey, {
      systemInstruction: { parts: [{ text: opts.system }] },
      contents,
      tools: [{ functionDeclarations }],
      toolConfig: { functionCallingConfig: { mode: lastRound ? 'NONE' : 'AUTO' } },
      generationConfig: { maxOutputTokens: 2048 },
    });
    const candidate = data.candidates?.[0];
    const content = candidate?.content;
    const parts = content?.parts ?? [];
    const calls = parts.filter((p) => p.functionCall);

    if (calls.length === 0 || lastRound) {
      const text = parts
        .filter((p) => p.text && !p.thought)
        .map((p) => p.text)
        .join('')
        .trim();
      if (!text) throw new ProviderError('no_answer', `finishReason=${candidate?.finishReason ?? 'none'}`);
      return { text, toolsUsed };
    }

    // Send the model's turn back exactly as received: its parts carry the
    // thought signatures that Gemini 3 models require on the next request.
    contents.push({ role: 'model', parts });
    contents.push({
      role: 'user',
      parts: calls.map(({ functionCall }) => {
        const fc = functionCall!;
        const tool = opts.tools.find((t) => t.name === fc.name);
        toolsUsed.push(fc.name);
        let result: unknown;
        try {
          result = tool ? tool.run(fc.args ?? {}) : { error: `Unknown tool ${fc.name}` };
        } catch (err) {
          result = { error: `Tool failed: ${(err as Error).message}` };
        }
        return { functionResponse: { name: fc.name, ...(fc.id ? { id: fc.id } : {}), response: { result } } };
      }) as Part[],
    });
  }
  throw new ProviderError('no_answer'); // unreachable: the last round always returns or throws
}
