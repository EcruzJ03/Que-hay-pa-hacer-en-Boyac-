type GeminiResponse = {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
};

type GenerateOptions = { models?: string[] };

const safetySettings = [
  { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
  { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
  { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
  { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function configuredModels(kind: "question" | "agent") {
  if (kind === "question") {
    return [
      process.env["AI_QUESTION_MODEL_1"]?.trim() || "gemini-3.5-flash-lite",
      process.env["AI_QUESTION_MODEL_2"]?.trim() || "gemini-3.8-flash-lite",
      process.env["AI_QUESTION_MODEL_3"]?.trim() || "gemini-flash-lite-latest",
    ];
  }
  return [
    process.env["AI_AGENT_MODEL"]?.trim() || process.env["AI_MODEL"]?.trim() || "gemini-3.8-flash",
    process.env["AI_AGENT_FALLBACK_MODEL"]?.trim() || "gemini-3.5-flash",
  ];
}

function providerConfig(model: string) {
  const endpoint = process.env["AI_API_URL"];
  const apiKey = process.env["AI_API_KEY"];
  if (!endpoint) throw new Error("AI_API_URL no está configurada en el servidor.");
  const url = new URL(endpoint);
  const configuredKey = apiKey?.trim() || url.searchParams.get("key");
  if (!configuredKey) throw new Error("AI_API_KEY no está configurada en el servidor.");
  return { endpoint, configuredKey, model };
}

function geminiUrl(endpoint: string, apiKey: string, model: string) {
  const url = endpoint.includes("generateContent")
    ? new URL(endpoint)
    : new URL(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`);
  if (endpoint.includes("generateContent")) {
    url.pathname = url.pathname.replace(
      /\/models\/[^/:]+:generateContent$/,
      `/models/${model}:generateContent`,
    );
    if (!url.pathname.includes("/models/")) url.searchParams.set("model", model);
  }
  if (!url.searchParams.has("key")) url.searchParams.set("key", apiKey);
  return url.toString();
}

function extractText(payload: GeminiResponse): string {
  return (
    payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim() ?? ""
  );
}

function retryable(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /\b(429|500|502|503|504)\b|timeout|timed out|fetch failed|network/i.test(message);
}

async function callGemini(body: object, model: string): Promise<string> {
  const { endpoint, configuredKey } = providerConfig(model);
  const response = await fetch(geminiUrl(endpoint, configuredKey, model), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 240);
    throw new Error(`Gemini respondió ${response.status}: ${detail}`);
  }
  const text = extractText((await response.json()) as GeminiResponse);
  if (!text) throw new Error("Gemini devolvió una respuesta vacía.");
  return text;
}

async function callWithRetry(body: object, models: string[]) {
  let lastError: unknown;
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        return await callGemini(body, model);
      } catch (error) {
        lastError = error;
        if (!retryable(error) || attempt === 1) break;
        // Backoff fijo para absorber picos 503 sin inundar nuevamente al proveedor.
        await wait(2000);
      }
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("El proveedor de IA no está disponible.");
}

export async function generateText(
  prompt: string,
  system: string,
  history: Array<{ role: "user" | "assistant"; content: string }> = [],
  options?: GenerateOptions,
) {
  const text = await callWithRetry(
    {
      systemInstruction: { parts: [{ text: system }] },
      contents: [
        ...history.map((item) => ({
          role: item.role === "assistant" ? ("model" as const) : ("user" as const),
          parts: [{ text: item.content }],
        })),
        { role: "user" as const, parts: [{ text: prompt }] },
      ],
      safetySettings,
      generationConfig: { temperature: 0.25, maxOutputTokens: 900 },
    },
    options?.models?.length ? options.models : configuredModels("question"),
  );
  return text;
}

export async function generateJson<T>(
  prompt: string,
  system: string,
  options?: GenerateOptions,
): Promise<T> {
  const text = await callWithRetry(
    {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      safetySettings,
      generationConfig: {
        temperature: 0.15,
        responseMimeType: "application/json",
        maxOutputTokens: 4096,
      },
    },
    options?.models?.length ? options.models : configuredModels("agent"),
  );
  return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "")) as T;
}
