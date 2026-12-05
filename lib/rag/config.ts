import 'server-only'

export const CHAT_MODEL = process.env.GEMINI_CHAT_MODEL || 'gemini-3.5-flash'
export const EMBEDDING_MODEL = process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001'

export const CHUNK_SIZE = 700
export const CHUNK_OVERLAP = 100
export const RETRIEVAL_K = 4

export const MISSING_KEY_MESSAGE =
  'No Gemini API key found. Set GOOGLE_API_KEY or GEMINI_API_KEY in .env.local (or in your Vercel project environment variables) and restart the server. You can create a key at https://aistudio.google.com/apikey.'

export class MissingApiKeyError extends Error {
  constructor() {
    super(MISSING_KEY_MESSAGE)
    this.name = 'MissingApiKeyError'
  }
}

export function getGeminiApiKey(): string | undefined {
  const key = process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY
  return key?.trim() || undefined
}

export function requireGeminiApiKey(): string {
  const key = getGeminiApiKey()
  if (!key) throw new MissingApiKeyError()
  return key
}

export function isRateLimitError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const record = error as { status?: number; statusCode?: number; message?: string }
  if (record.status === 429 || record.statusCode === 429) return true
  const message = record.message?.toLowerCase() ?? ''
  return message.includes('429') || message.includes('rate limit') || message.includes('quota') || message.includes('resource_exhausted')
}
