import { GoogleGenAI } from "@google/genai";

const defaultApiKey = process.env.GOOGLE_AI_API_KEY;

export const gemini = defaultApiKey
  ? new GoogleGenAI({ apiKey: defaultApiKey })
  : null;

/**
 * Returns a GoogleGenAI client using the provided custom API key when set,
 * otherwise falling back to the server-configured GOOGLE_AI_API_KEY client.
 */
export function getGeminiClient(apiKey?: string): GoogleGenAI {
  const customKey = apiKey?.trim();

  if (customKey) {
    return new GoogleGenAI({ apiKey: customKey });
  }

  if (!gemini) {
    throw new Error("GOOGLE_AI_API_KEY is not defined");
  }

  return gemini;
}
