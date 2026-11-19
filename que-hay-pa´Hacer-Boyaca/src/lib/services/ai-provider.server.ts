type GeminiResponse = {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
};

const safetySettings = [
  { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
  { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
  { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
  { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
];

function providerConfig() {
  const endpoint = process.env["AI_API_URL"];
  const apiKey = process.env["AI_API_KEY"];
  const model = process.env["AI_MODEL"] ?? "gemini-3.8-flash";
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

async function callGemini(body: object): Promise<string> {
  const { endpoint, configuredKey, model } = providerConfig();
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

export async function generateText(
  prompt: string,
  system: string,
  history: Array<{ role: "user" | "assistant"; content: string }> = [],
) {
  return callGemini({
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
  });
}

export async function generateJson<T>(prompt: string, system: string): Promise<T> {
  const text = await callGemini({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    safetySettings,
    generationConfig: {
      temperature: 0.15,
      responseMimeType: "application/json",
      maxOutputTokens: 1800,
    },
  });
  return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "")) as T;
}
