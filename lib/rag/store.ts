import 'server-only'
import { Document } from '@langchain/core/documents'
import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai'
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters'
import { MemoryVectorStore } from '@langchain/classic/vectorstores/memory'
import { CHUNK_OVERLAP, CHUNK_SIZE, EMBEDDING_MODEL, RETRIEVAL_K, requireGeminiApiKey } from './config'
import { loadKnowledgeDocuments } from './knowledge'
import type { ChunkMetadata, KnowledgeBaseDocument, RetrievedSource, SourceFilter } from './types'

interface RagStore {
  vectorStore: MemoryVectorStore
  chunkCount: number
  documents: KnowledgeBaseDocument[]
}

declare global {
  var __lkyRagStore: RagStore | undefined
  var __lkyRagStorePromise: Promise<RagStore> | undefined
}

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: CHUNK_SIZE,
  chunkOverlap: CHUNK_OVERLAP,
  separators: ['\n\n', '\n', ' ', ''],
})

async function buildChunks(): Promise<{ chunks: Document<ChunkMetadata>[]; documents: KnowledgeBaseDocument[] }> {
  const loaded = await loadKnowledgeDocuments()
  const chunks: Document<ChunkMetadata>[] = []

  for (const { text, metadata } of loaded) {
    if (!text) continue
    const pieces = await splitter.splitText(text)
    pieces.forEach((pageContent, chunkIndex) => {
      chunks.push(new Document<ChunkMetadata>({ pageContent, metadata: { ...metadata, chunkIndex } }))
    })
  }

  const documents = loaded.map(({ metadata }) => ({
    document_id: metadata.document_id,
    title: metadata.title,
    year: metadata.year,
    source_type: metadata.source_type,
  }))

  return { chunks, documents }
}

async function initialiseStore(): Promise<RagStore> {
  const apiKey = requireGeminiApiKey()
  const { chunks, documents } = await buildChunks()

  const embeddings = new GoogleGenerativeAIEmbeddings({ apiKey, model: EMBEDDING_MODEL })
  const vectorStore = await MemoryVectorStore.fromDocuments(chunks, embeddings)

  return { vectorStore, chunkCount: chunks.length, documents }
}

/** Embeds the knowledge base once per server process and reuses it across requests and hot reloads. */
export async function getRagStore(): Promise<RagStore> {
  if (globalThis.__lkyRagStore) return globalThis.__lkyRagStore

  globalThis.__lkyRagStorePromise ??= initialiseStore()
    .then((store) => {
      globalThis.__lkyRagStore = store
      return store
    })
    .catch((error: unknown) => {
      globalThis.__lkyRagStorePromise = undefined
      throw error
    })

  return globalThis.__lkyRagStorePromise
}

export function getCachedRagStore(): RagStore | undefined {
  return globalThis.__lkyRagStore
}

/** Chunk count without embedding anything — safe to call for status displays. */
export async function previewKnowledgeBase(): Promise<{ chunkCount: number; documents: KnowledgeBaseDocument[] }> {
  const cached = getCachedRagStore()
  if (cached) return { chunkCount: cached.chunkCount, documents: cached.documents }
  const { chunks, documents } = await buildChunks()
  return { chunkCount: chunks.length, documents }
}

const EXCERPT_LENGTH = 280

function toExcerpt(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > EXCERPT_LENGTH ? `${flat.slice(0, EXCERPT_LENGTH).trimEnd()}…` : flat
}

export interface RetrievedChunk {
  text: string
  metadata: ChunkMetadata
  source: RetrievedSource
}

export async function retrieveChunks(query: string, filter: SourceFilter): Promise<RetrievedChunk[]> {
  const { vectorStore } = await getRagStore()
  const results = await vectorStore.similaritySearch(
    query,
    RETRIEVAL_K,
    filter === 'all' ? undefined : (doc: Document) => doc.metadata.source_type === filter,
  )

  return results.map((doc) => {
    const metadata = doc.metadata as ChunkMetadata
    return {
      text: doc.pageContent,
      metadata,
      source: {
        id: `${metadata.document_id}#${metadata.chunkIndex}`,
        title: metadata.title,
        year: metadata.year,
        source_type: metadata.source_type,
        location: metadata.location,
        chunkIndex: metadata.chunkIndex,
        excerpt: toExcerpt(doc.pageContent),
      },
    }
  })
}
