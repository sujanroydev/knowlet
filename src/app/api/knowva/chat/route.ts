import { NextRequest } from "next/server";

import { DEFAULT_MODEL, isPremiumModel } from "@/config/ai";
import { authGate } from "@/lib/auth/authGate";
import { buildDefaultPrompt } from "@/services/knowva/generation/default";
import { generateStream, extractMemories } from "@/services/knowva";
import { createMemories, getMemories } from "@/db/knowva/memory";
import { fetchMessages } from "@/db/knowva/message";
import { generatePrompt } from "@/services/knowva/generation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { text, mode, model, chatId, apiKey } = body;

    if (!text) {
      return new Response(
        JSON.stringify({ success: false, error: "No text provided" }),
        { status: 400, headers: corsHeaders() },
      );
    }

    const { ok, res, payload } = await authGate(req);
    if (!ok || !payload) return res;

    const customApiKey =
      typeof apiKey === "string" && apiKey.trim() ? apiKey.trim() : undefined;

    const requestedModel =
      typeof model === "string" && model.trim() ? model.trim() : DEFAULT_MODEL;

    // Non-admin users can only use premium/custom models when supplying their own API key.
    const effectiveModel =
      customApiKey ||
      payload.role === "admin" ||
      !isPremiumModel(requestedModel)
        ? requestedModel
        : DEFAULT_MODEL;

    void (async () => {
      try {
        const memories = await extractMemories(text, customApiKey);
        await createMemories(memories, payload.user_id);
      } catch (error) {
        console.error("Memory extraction failed:", error);
      }
    })();

    let prompt = "";

    if (["quiz", "short", "explain", "create-resource"].includes(mode)) {
      prompt = generatePrompt(mode, text);
    } else {
      let userMemories = "";
      let recentConversation = "";
      let conversationSummary = "";

      const result = await Promise.allSettled([
        getMemories(payload.user_id),
        fetchMessages(chatId),
      ]);

      const memories = result[0].status === "fulfilled" ? result[0].value : [];
      const messages = result[1].status === "fulfilled" ? result[1].value : [];

      userMemories = memories.map((memory) => `- ${memory.content}`).join("\n");

      messages.pop();
      recentConversation = messages
        .map((message) => `${message.role}: ${message.content}`)
        .join("\n");

      prompt = buildDefaultPrompt(
        text,
        userMemories,
        recentConversation,
        conversationSummary,
      );
    }

    const stream = await generateStream({
      prompt,
      mode,
      model: effectiveModel,
      apiKey: customApiKey,
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  } catch (err) {
    const message = (err as any).message || "";
    const lowerMessage = message.toLowerCase();

    if (
      lowerMessage.includes("api_key_invalid") ||
      lowerMessage.includes("api key not valid") ||
      lowerMessage.includes("permission_denied") ||
      lowerMessage.includes("401") ||
      lowerMessage.includes("403")
    ) {
      return new Response(
        JSON.stringify({
          type: "invalid_api_key",
          error:
            "Invalid Gemini API key or insufficient permissions. Please check your API key.",
        }),
        { status: 400, headers: corsHeaders() },
      );
    }

    if (
      message.includes("429") ||
      lowerMessage.includes("quota") ||
      lowerMessage.includes("too many requests")
    ) {
      const waitTime = extractRetryTime(message);
      return new Response(
        JSON.stringify({
          type: "rate_limit",
          error: `⏳ AI limit reached. Try again in ${waitTime} seconds.`,
          retryAfter: waitTime,
        }),
        { status: 429, headers: corsHeaders() },
      );
    }

    return new Response(
      JSON.stringify({
        type: "server_error",
        error: "Something went wrong. Please try again.",
      }),
      { status: 500, headers: corsHeaders() },
    );
  }
}

function cleanJSON(raw: string) {
  return raw
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();
}

function corsHeaders() {
  return {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
}

function extractRetryTime(errorMessage: string) {
  const match = errorMessage.match(/retryDelay":"(\d+)s"/);
  return match ? parseInt(match[1]) : 20;
}
