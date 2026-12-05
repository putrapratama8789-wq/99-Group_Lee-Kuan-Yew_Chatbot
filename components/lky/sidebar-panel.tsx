'use client'

import Image from 'next/image'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { KnowledgeStatusCard } from './knowledge-status-card'
import { SOURCE_FILTERS, SOURCE_FILTER_LABELS, type SourceFilter } from '@/lib/rag/types'

interface SidebarPanelProps {
  filter: SourceFilter
  onFilterChange: (filter: SourceFilter) => void
  onReset: () => void
  canReset: boolean
}

export function SidebarPanel({ filter, onFilterChange, onReset, canReset }: SidebarPanelProps) {
  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto p-6">
      <header className="flex flex-col gap-4">
        <p className="font-sans text-xs font-semibold uppercase tracking-widest text-primary">The Archive Edition</p>
        <figure className="flex flex-col gap-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-sm border border-border">
            <Image
              src="/images/singapore-1966-archival.png"
              alt="Archival photograph of the Singapore River waterfront in the 1960s"
              fill
              sizes="(min-width: 1024px) 320px, 80vw"
              className="object-cover grayscale-[30%]"
              priority
            />
          </div>
          <figcaption className="font-sans text-xs text-muted-foreground">Singapore River, mid-1960s.</figcaption>
        </figure>
        <div className="flex flex-col gap-1 border-t-2 border-foreground pt-3">
          <h2 className="font-serif text-2xl font-black leading-tight text-balance">Lee Kuan Yew</h2>
          <p className="font-sans text-sm text-muted-foreground">1923–2015 — Founding Prime Minister of Singapore</p>
        </div>
        <p className="font-serif text-sm leading-relaxed text-pretty text-foreground">
          Led Singapore from a resource-poor port to a first-world city-state across 31 years as Prime Minister. Known for
          pragmatism, meritocracy and an unsentimental reading of power.
        </p>
      </header>

      <KnowledgeStatusCard />

      <section className="flex flex-col gap-2" aria-labelledby="filter-label">
        <h3 id="filter-label" className="font-sans text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Source Filter
        </h3>
        <Select value={filter} onValueChange={(value) => value && onFilterChange(value as SourceFilter)}>
          <SelectTrigger className="w-full bg-card" aria-labelledby="filter-label">
            <SelectValue>{(value: SourceFilter) => SOURCE_FILTER_LABELS[value]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {SOURCE_FILTERS.map((option) => (
              <SelectItem key={option} value={option}>
                {SOURCE_FILTER_LABELS[option]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="font-sans text-xs leading-relaxed text-muted-foreground">
          Restricts which archive passages inform the next answer.
        </p>
      </section>

      <div className="mt-auto">
        <Button variant="outline" className="w-full bg-card" onClick={onReset} disabled={!canReset}>
          <RotateCcw aria-hidden="true" />
          Reset Conversation
        </Button>
      </div>
    </div>
  )
}
