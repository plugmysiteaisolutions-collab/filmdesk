import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogle } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { type LanguageModel, wrapLanguageModel } from 'ai';

export type ModelChoice = { provider: string; model: string; key: string; baseUrl?: string };
type Provider = { id: string; name: string; keyHint: string; example: string; url?: string };

/** Hosted services a business can pick in the app. Any other OpenAI-style server is set by the operator with AI_BASE_URL. */
export const PROVIDERS: Provider[] = [
  { id: 'anthropic', name: 'Claude (Anthropic)', keyHint: 'console.anthropic.com', example: 'claude-opus-5-6' },
  { id: 'openai', name: 'OpenAI', keyHint: 'platform.openai.com', example: '' },
  { id: 'google', name: 'Gemini (Google)', keyHint: 'aistudio.google.com', example: '' },
  { id: 'openrouter', name: 'OpenRouter (many models)', keyHint: 'openrouter.ai', example: '', url: 'https://openrouter.ai/api/v1' },
  { id: 'mistral', name: 'Mistral', keyHint: 'console.mistral.ai', example: '', url: 'https://api.mistral.ai/v1' },
  { id: 'deepseek', name: 'DeepSeek', keyHint: 'platform.deepseek.com', example: '', url: 'https://api.deepseek.com/v1' },
  { id: 'xai', name: 'Grok (xAI)', keyHint: 'console.x.ai', example: '', url: 'https://api.x.ai/v1' },
  { id: 'groq', name: 'Groq', keyHint: 'console.groq.com', example: '', url: 'https://api.groq.com/openai/v1' },
];

export function envChoice(env = process.env): ModelChoice | null {
  const model = env.AI_MODEL ?? '';
  if (env.AI_BASE_URL && model) return { provider: 'custom', model, key: env.AI_API_KEY ?? '', baseUrl: env.AI_BASE_URL };
  const pick = (provider: string, key: string | undefined, fallback = '') => {
    const named = model.startsWith(`${provider}/`) ? model.slice(provider.length + 1) : '';
    return key && (named || (!model && fallback)) ? { provider, model: named || fallback, key } : null;
  };
  return pick('anthropic', env.ANTHROPIC_API_KEY, 'claude-opus-5-6') ?? pick('openai', env.OPENAI_API_KEY) ?? pick('google', env.GOOGLE_GENERATIVE_AI_API_KEY);
}

export function languageModel(c: ModelChoice): LanguageModel {
  if (c.provider === 'anthropic') return createAnthropic({ apiKey: c.key })(c.model);
  if (c.provider === 'openai') return createOpenAI({ apiKey: c.key })(c.model);
  if (c.provider === 'google') return createGoogle({ apiKey: c.key })(c.model);
  const baseURL = c.provider === 'custom' ? c.baseUrl : PROVIDERS.find((p) => p.id === c.provider)?.url;
  if (!baseURL) throw new Error(`Unknown AI provider: ${c.provider}`);
  return createOpenAICompatible({ name: c.provider, baseURL, ...(c.key ? { apiKey: c.key } : {}) })(c.model);
}

/** Reports how many tokens each answer used, also when the answer turns out to be unusable. */
export function metered(model: LanguageModel, used: (input: number, output: number) => void): LanguageModel {
  if (typeof model === 'string') return model;
  return wrapLanguageModel({ model, middleware: { wrapGenerate: async ({ doGenerate }) => { const r = await doGenerate(); used(r.usage.inputTokens.total ?? 0, r.usage.outputTokens.total ?? 0); return r; } } } as Parameters<typeof wrapLanguageModel>[0]);
}
