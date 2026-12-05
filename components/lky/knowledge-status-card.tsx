'use client'

import { FileText } from 'lucide-react'
import { useKnowledgeStatus } from '@/hooks/use-knowledge-status'
import { cn } from '@/lib/utils'

function StatusDot({ tone }: { tone: 'ready' | 'idle' | 'error' }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-block size-2 rounded-full',
        tone === 'ready' && 'bg-primary',
        tone === 'idle' && 'border border-muted-foreground',
        tone === 'error' && 'bg-foreground',
      )}
    />
  )
}

export function KnowledgeStatusCard() {
  const { data, isLoading } = useKnowledgeStatus()

  const tone = !data ? 'idle' : !data.hasApiKey || data.error ? 'error' : data.ready ? 'ready' : 'idle'
  const label = isLoading
    ? 'Checking…'
    : !data?.hasApiKey
      ? 'API key missing'
      : data.error
        ? 'Error'
        : data.ready
          ? 'Indexed & live'
          : 'Indexes on first question'

  return (
    <section aria-labelledby="kb-heading" className="flex flex-col gap-3 rounded-sm border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 id="kb-heading" className="font-sans text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Knowledge Base
        </h3>
        <span className="flex items-center gap-2 font-sans text-xs text-foreground" role="status">
          <StatusDot tone={tone} />
          {label}
        </span>
      </div>

      <ul className="flex flex-col gap-2">
        {(data?.documents ?? []).map((doc) => (
          <li key={doc.document_id} className="flex items-start gap-2">
            <FileText className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <div className="flex flex-col">
              <span className="font-serif text-sm leading-snug">
                {doc.year} {doc.source_type === 'speech' ? 'Queenstown Speech' : 'IHT Interview'}
              </span>
              <span className="font-sans text-xs text-muted-foreground line-clamp-1">{doc.title}</span>
            </div>
          </li>
        ))}
        {isLoading && <li className="font-sans text-xs text-muted-foreground">Loading documents…</li>}
      </ul>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-border pt-3 font-sans text-xs">
        <dt className="text-muted-foreground">Chunks</dt>
        <dd className="text-right tabular-nums">{data?.chunkCount ?? '—'}</dd>
        <dt className="text-muted-foreground">Chat model</dt>
        <dd className="truncate text-right">{data?.chatModel ?? '—'}</dd>
        <dt className="text-muted-foreground">Embeddings</dt>
        <dd className="truncate text-right">{data?.embeddingModel ?? '—'}</dd>
        <dt className="text-muted-foreground">Pipeline</dt>
        <dd className="text-right">Gemini + LangChain</dd>
      </dl>
    </section>
  )
}
