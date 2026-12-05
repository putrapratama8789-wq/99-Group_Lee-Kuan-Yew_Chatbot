'use client'

import useSWR from 'swr'
import type { KnowledgeBaseStatus } from '@/lib/rag/types'

async function fetchStatus(url: string): Promise<KnowledgeBaseStatus> {
  const res = await fetch(url, { cache: 'no-store' })
  return res.json()
}

export function useKnowledgeStatus() {
  return useSWR<KnowledgeBaseStatus>('/api/status', fetchStatus, { revalidateOnFocus: false })
}
