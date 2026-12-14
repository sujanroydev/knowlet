import { getGeminiClient } from "@/lib/gemini";
import { DEFAULT_MODEL, ModelId } from "@/config/ai";
import { quizSchema } from "./generation/quiz";
import { createResourceSchema } from "./generation/resource";
import { Mode } from "@/types/knowva";

type GenerateOptions = {
  prompt: string;
  mode?: Mode;
  model?: ModelId;
  apiKey?: string;
};

export class GenerationOutputLimitError extends Error {
  constructor() {
    super(
      "The AI response reached its output limit. Try generating a smaller portion at a time.",
    );
    this.name = "GenerationOutputLimitError";
  }
}

export async function generate({
  prompt,
  model = DEFAULT_MODEL,
  apiKey,
}: GenerateOptions): Promise<string> {
  try {
    const client = getGeminiClient(apiKey);
    const response = await client.models.generateContent({
      model,
      contents: prompt,
    });

    if (!response.text) throw new Error("Failed to generate response");

    return response.text.trim();
  } catch (error: any) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to generate AI response.";

    throw new Error(message);
  }
}

export async function _generate({
  prompt,
  schema,
  model = DEFAULT_MODEL,
  stream = false,
  apiKey,
}: {
  prompt: string;
  schema?: any;
  model?: ModelId;
  stream?: boolean;
  apiKey?: string;
}) {
  try {
    const client = getGeminiClient(apiKey);
    const payload = {
      model,
      contents: prompt,
      config: schema
        ? {
            responseMimeType: "application/json",
            responseSchema: schema,
          }
        : undefined,
    };

    if (!stream) {
      const response = await client.models.generateContent(payload);

      if (
        response.candidates?.some(
          (candidate) => candidate.finishReason === "MAX_TOKENS",
        )
      ) {
        throw new GenerationOutputLimitError();
      }

      if (!response.text) throw new Error("Failed to generate response");

      return response.text.trim();
    }
    const geminiStream = await client.models.generateContentStream(payload);

    return geminiStream;
  } catch (error: any) {
    if (error instanceof GenerationOutputLimitError) throw error;

    const message =
      error instanceof Error
        ? error.message
        : "Failed to generate AI response.";

    throw new Error(message);
  }
}

export async function generateStream({
  prompt,
  mode = "chat",
  model = DEFAULT_MODEL,
  apiKey,
}: GenerateOptions): Promise<ReadableStream<any>> {
  const responseSchema = {
    quiz: quizSchema,
    "create-resource": createResourceSchema,
  } as const;

  const schema =
    mode === "create-resource" || mode === "quiz"
      ? responseSchema[mode]
      : undefined;

  return _generateStream({
    prompt,
    schema,
    model,
    apiKey,
  });
}

export async function _generateStream({
  prompt,
  schema,
  model = DEFAULT_MODEL,
  apiKey,
}: {
  prompt: string;
  schema?: any;
  model?: ModelId;
  apiKey?: string;
}): Promise<ReadableStream<any>> {
  try {
    const client = getGeminiClient(apiKey);
    const stream = await client.models.generateContentStream({
      model,
      contents: prompt,
      config: schema
        ? {
            responseMimeType: "application/json",
            responseSchema: schema,
          }
        : undefined,
    });

    const encoder = new TextEncoder();

    const responseStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const text = chunk.text ?? "";

            if (text) {
              controller.enqueue(encoder.encode(text));
            }
          }

          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return responseStream;
  } catch (error: any) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to generate AI response.";

    throw new Error(message);
  }
}
