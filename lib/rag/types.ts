import type { UIMessage } from 'ai'

export type SourceType = 'interview' | 'speech'
export type SourceFilter = 'all' | SourceType

export const SOURCE_FILTERS: readonly SourceFilter[] = ['all', 'interview', 'speech'] as const

export const SOURCE_FILTER_LABELS: Record<SourceFilter, string> = {
  all: 'All Sources',
  speech: '1966 Queenstown Speech',
  interview: '2007 IHT Interview',
}

export interface DocumentMetadata {
  document_id: string
  source_type: SourceType
  title: string
  date: string
  year: number
  location: string
  themes: string[]
  occasion?: string
}

export interface ChunkMetadata extends DocumentMetadata {
  chunkIndex: number
}

export interface RetrievedSource {
  id: string
  title: string
  year: number
  source_type: SourceType
  location: string
  chunkIndex: number
  excerpt: string
}

export interface KnowledgeBaseDocument {
  document_id: string
  title: string
  year: number
  source_type: SourceType
}

export interface KnowledgeBaseStatus {
  ready: boolean
  hasApiKey: boolean
  chunkCount: number
  documents: KnowledgeBaseDocument[]
  chatModel: string
  embeddingModel: string
  error?: string
}

export type LkyDataParts = {
  sources: { sources: RetrievedSource[]; filter: SourceFilter }
}

export type LkyUIMessage = UIMessage<never, LkyDataParts>

export interface ChatErrorBody {
  error: string
  code: 'missing_api_key' | 'rate_limited' | 'bad_request' | 'index_failed' | 'empty_retrieval' | 'unknown'
}
