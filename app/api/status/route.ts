import { CHAT_MODEL, EMBEDDING_MODEL, getGeminiApiKey, MISSING_KEY_MESSAGE } from '@/lib/rag/config'
import { getCachedRagStore, previewKnowledgeBase } from '@/lib/rag/store'
import type { KnowledgeBaseStatus } from '@/lib/rag/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const hasApiKey = Boolean(getGeminiApiKey())
  const base = { hasApiKey, chatModel: CHAT_MODEL, embeddingModel: EMBEDDING_MODEL }

  try {
    const { chunkCount, documents } = await previewKnowledgeBase()
    const status: KnowledgeBaseStatus = {
      ...base,
      ready: Boolean(getCachedRagStore()),
      chunkCount,
      documents,
      ...(hasApiKey ? {} : { error: MISSING_KEY_MESSAGE }),
    }
    return Response.json(status)
  } catch (error) {
    const status: KnowledgeBaseStatus = {
      ...base,
      ready: false,
      chunkCount: 0,
      documents: [],
      error: error instanceof Error ? error.message : 'Could not read knowledge base files.',
    }
    return Response.json(status, { status: 500 })
  }
}
