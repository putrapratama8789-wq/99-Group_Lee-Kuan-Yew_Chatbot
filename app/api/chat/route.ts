import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { convertToModelMessages, createUIMessageStream, createUIMessageStreamResponse, streamText } from 'ai'
import { z } from 'zod'
import { CHAT_MODEL, MissingApiKeyError, getGeminiApiKey, isRateLimitError, MISSING_KEY_MESSAGE } from '@/lib/rag/config'
import { loadPersonaSystemPrompt } from '@/lib/rag/knowledge'
import { buildGroundedSystemPrompt } from '@/lib/rag/prompt'
import { retrieveChunks, type RetrievedChunk } from '@/lib/rag/store'
import { SOURCE_FILTERS, type ChatErrorBody, type LkyUIMessage, type SourceFilter } from '@/lib/rag/types'

export const runtime = 'nodejs'
export const maxDuration = 60

const requestSchema = z.object({
  messages: z.array(z.custom<LkyUIMessage>((value) => typeof value === 'object' && value !== null && 'role' in value)).min(1),
  filter: z.enum(SOURCE_FILTERS as [SourceFilter, ...SourceFilter[]]).default('all'),
})

function errorResponse(status: number, body: ChatErrorBody): Response {
  return Response.json(body, { status })
}

function latestUserQuery(messages: LkyUIMessage[]): string {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')
  if (!lastUser) return ''
  return lastUser.parts
    .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
    .map((p) => p.text)
    .join('\n')
    .trim()
}

function describeStreamError(error: unknown): string {
  console.error('[lky] Generation failed:', error)
  if (isRateLimitError(error)) return 'Gemini rate limit reached. Please wait a moment and try again.'
  if (error instanceof Error) return error.message
  return 'Something went wrong while generating a response.'
}

export async function POST(req: Request) {
  const apiKey = getGeminiApiKey()
  if (!apiKey) return errorResponse(500, { error: MISSING_KEY_MESSAGE, code: 'missing_api_key' })

  let parsed: z.infer<typeof requestSchema>
  try {
    parsed = requestSchema.parse(await req.json())
  } catch {
    return errorResponse(400, { error: 'Invalid request body.', code: 'bad_request' })
  }

  const { messages, filter } = parsed
  const query = latestUserQuery(messages)
  if (!query) return errorResponse(400, { error: 'Please enter a question.', code: 'bad_request' })
  if (query.length > 4000) return errorResponse(400, { error: 'Question is too long (max 4,000 characters).', code: 'bad_request' })

  let chunks: RetrievedChunk[]
  let persona: string
  try {
    ;[chunks, persona] = await Promise.all([retrieveChunks(query, filter), loadPersonaSystemPrompt()])
  } catch (error) {
    if (error instanceof MissingApiKeyError) return errorResponse(500, { error: error.message, code: 'missing_api_key' })
    if (isRateLimitError(error)) {
      return errorResponse(429, {
        error: 'Gemini embedding quota or rate limit reached while indexing the knowledge base. Please wait a minute and try again.',
        code: 'rate_limited',
      })
    }
    console.error('[lky] Knowledge base initialisation failed:', error)
    return errorResponse(500, {
      error: `Could not index the knowledge base: ${error instanceof Error ? error.message : 'unknown error'}`,
      code: 'index_failed',
    })
  }

  const google = createGoogleGenerativeAI({ apiKey })

  const stream = createUIMessageStream<LkyUIMessage>({
    originalMessages: messages,
    execute: async ({ writer }) => {
      writer.write({
        type: 'data-sources',
        data: { sources: chunks.map((c) => c.source), filter },
      })

      const result = streamText({
        model: google(CHAT_MODEL),
        system: buildGroundedSystemPrompt(persona, chunks),
        messages: await convertToModelMessages(messages),
        temperature: 0.5,
      })

      writer.merge(result.toUIMessageStream({ sendStart: false, onError: describeStreamError }))
    },
    onError: describeStreamError,
  })

  return createUIMessageStreamResponse({ stream })
}
