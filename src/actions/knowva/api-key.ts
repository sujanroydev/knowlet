"use server";

import { DEFAULT_MODEL } from "@/config/ai";
import { getAuthenticatedUserId } from "@/lib/auth/getAuthenticatedUserId";
import { getGeminiClient } from "@/lib/gemini";

/**
 * Verifies a user-supplied Gemini API key (and optional model ID) via the Gemini API.
 */
export async function verifyCustomGeminiApiKey({
  apiKey,
  model,
}: {
  apiKey: string;
  model?: string;
}): Promise<{ valid: boolean; error?: string }> {
  await getAuthenticatedUserId();

  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    return { valid: false, error: "Please enter a Gemini API key." };
  }

  const targetModel = model?.trim() || DEFAULT_MODEL;

  try {
    const client = getGeminiClient(trimmedKey);
    await client.models.get({ model: targetModel });

    return { valid: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to verify API key.";
    const lower = message.toLowerCase();

    if (
      lower.includes("api_key_invalid") ||
      lower.includes("api key not valid") ||
      lower.includes("401") ||
      lower.includes("403")
    ) {
      return {
        valid: false,
        error: "Invalid Gemini API key. Please check and try again.",
      };
    }

    if (lower.includes("not found") || lower.includes("404")) {
      return {
        valid: false,
        error: `Model "${targetModel}" was not found for this API key.`,
      };
    }

    return { valid: false, error: message };
  }
}
