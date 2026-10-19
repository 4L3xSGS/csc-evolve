export type ModelMessage = Readonly<{ role: "system" | "user"; content: string }>;
export interface ModelProvider { readonly name: string; generate(messages: readonly ModelMessage[], signal?: AbortSignal): Promise<string> }
export class MockModelProvider implements ModelProvider {
  readonly name = "mock";
  async generate(messages: readonly ModelMessage[]): Promise<string> {
    const objective = messages.findLast(message => message.role === "user")?.content ?? "";
    return JSON.stringify({ summary: "Simulação controlada, sem consulta a modelo externo.", actions: [objective.slice(0, 180)], assumptions: ["Sem dados operacionais verificados."] });
  }
}
/** Server-side only. Requires explicit opt-in; do not expose API keys to browser bundles. */
export class OpenAICompatibleProvider implements ModelProvider {
  readonly name = "openai-compatible";
  constructor(private readonly endpoint: string, private readonly model: string, private readonly apiKey: string) {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" || !apiKey || !model) throw new Error("Invalid provider configuration");
  }
  async generate(messages: readonly ModelMessage[], signal?: AbortSignal): Promise<string> {
    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ model: this.model, messages, temperature: 0 }),
      signal,
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Model provider error: ${response.status}`);
    const body: unknown = await response.json();
    if (!body || typeof body !== "object" || !("choices" in body)) throw new Error("Invalid provider response");
    const choices = (body as { choices?: Array<{ message?: { content?: unknown } }> }).choices;
    const content = choices?.[0]?.message?.content;
    if (typeof content !== "string" || content.length > 20000) throw new Error("Invalid provider content");
    return content;
  }
}
