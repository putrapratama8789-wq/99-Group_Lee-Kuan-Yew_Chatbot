'use client'

import { ChevronDown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import type { LkyUIMessage, RetrievedSource } from '@/lib/rag/types'

function messageText(message: LkyUIMessage): string {
  return message.parts
    .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
    .map((p) => p.text)
    .join('')
}

function messageSources(message: LkyUIMessage): RetrievedSource[] {
  for (const part of message.parts) {
    if (part.type === 'data-sources') return part.data.sources
  }
  return []
}

function Paragraphs({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).filter((b) => b.trim())
  return (
    <>
      {blocks.map((block, i) => (
        <p key={i} className="whitespace-pre-wrap">
          {block.replace(/\*\*(.+?)\*\*/g, '$1')}
        </p>
      ))}
    </>
  )
}

function SourcesDrawer({ sources }: { sources: RetrievedSource[] }) {
  return (
    <Collapsible className="rounded-sm border border-border bg-card">
      <CollapsibleTrigger className="group flex w-full items-center justify-between gap-2 px-4 py-3 text-left font-sans text-xs font-semibold uppercase tracking-widest text-muted-foreground hover:text-foreground">
        <span>
          Historical Context & Sources <span className="tabular-nums text-primary">({sources.length})</span>
        </span>
        <ChevronDown className="size-4 transition-transform group-data-[panel-open]:rotate-180" aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ol className="flex flex-col divide-y divide-border border-t border-border">
          {sources.map((source) => (
            <li key={source.id} className="flex flex-col gap-2 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={source.source_type === 'speech' ? 'default' : 'outline'} className="font-sans uppercase">
                  {source.source_type}
                </Badge>
                <span className="font-sans text-xs tabular-nums text-muted-foreground">
                  {source.year}
                  {source.location ? ` · ${source.location}` : ''} · passage {source.chunkIndex + 1}
                </span>
              </div>
              <p className="font-serif text-sm font-bold leading-snug">{source.title}</p>
              <blockquote className="border-l-2 border-border pl-3 font-serif text-sm italic leading-relaxed text-muted-foreground">
                {source.excerpt}
              </blockquote>
            </li>
          ))}
        </ol>
      </CollapsibleContent>
    </Collapsible>
  )
}

export function ChatMessage({ message, isStreaming }: { message: LkyUIMessage; isStreaming: boolean }) {
  const text = messageText(message)

  if (message.role === 'user') {
    return (
      <article className="flex flex-col items-end gap-1" aria-label="Your question">
        <span className="font-sans text-xs font-semibold uppercase tracking-widest text-muted-foreground">You asked</span>
        <div className="max-w-[85%] rounded-sm bg-secondary px-4 py-3 font-sans text-base leading-relaxed text-secondary-foreground">
          <p className="whitespace-pre-wrap">{text}</p>
        </div>
      </article>
    )
  }

  const sources = messageSources(message)

  return (
    <article className="flex flex-col gap-4" aria-label="Lee Kuan Yew's reply">
      <div className="flex items-center gap-3 border-t-2 border-foreground pt-2">
        <span className="font-sans text-xs font-semibold uppercase tracking-widest text-primary">Lee Kuan Yew</span>
        {isStreaming && (
          <span className="font-sans text-xs text-muted-foreground" role="status">
            composing…
          </span>
        )}
      </div>
      <div className="flex flex-col gap-4 font-serif text-base leading-relaxed text-foreground md:text-lg md:leading-relaxed">
        {text ? (
          <Paragraphs text={text} />
        ) : (
          isStreaming && <p className="italic text-muted-foreground">Recalling the record…</p>
        )}
      </div>
      {sources.length > 0 && <SourcesDrawer sources={sources} />}
      {!isStreaming && text && sources.length === 0 && (
        <p className="font-sans text-xs text-muted-foreground">
          No archive passages matched this question — the answer reasons from general principles.
        </p>
      )}
    </article>
  )
}
