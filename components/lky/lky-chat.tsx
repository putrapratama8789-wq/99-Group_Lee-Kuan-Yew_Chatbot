'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { AlertCircle, Menu } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useKnowledgeStatus } from '@/hooks/use-knowledge-status'
import { SOURCE_FILTER_LABELS, type ChatErrorBody, type LkyUIMessage, type SourceFilter } from '@/lib/rag/types'
import { ChatComposer } from './chat-composer'
import { ChatMessage } from './chat-message'
import { SidebarPanel } from './sidebar-panel'
import { WelcomeState } from './welcome-state'

function parseError(error: Error): { title: string; message: string } {
  try {
    const body = JSON.parse(error.message) as Partial<ChatErrorBody>
    if (body.error) {
      const titles: Record<ChatErrorBody['code'], string> = {
        missing_api_key: 'Gemini API key missing',
        rate_limited: 'Rate limit reached',
        bad_request: 'Request rejected',
        index_failed: 'Knowledge base unavailable',
        empty_retrieval: 'No matching passages',
        unknown: 'Something went wrong',
      }
      return { title: titles[body.code ?? 'unknown'], message: body.error }
    }
  } catch {}
  const rateLimited = /429|rate limit|quota/i.test(error.message)
  return {
    title: rateLimited ? 'Rate limit reached' : 'Something went wrong',
    message: error.message || 'The response could not be generated. Please try again.',
  }
}

export function LkyChat() {
  const [filter, setFilter] = useState<SourceFilter>('all')
  const [sheetOpen, setSheetOpen] = useState(false)
  const filterRef = useRef(filter)
  filterRef.current = filter

  const { data: status, mutate: refreshStatus } = useKnowledgeStatus()

  const transport = useMemo(
    () => new DefaultChatTransport<LkyUIMessage>({ api: '/api/chat', body: () => ({ filter: filterRef.current }) }),
    [],
  )

  const { messages, sendMessage, status: chatStatus, stop, error, setMessages, clearError } = useChat<LkyUIMessage>({
    transport,
    onFinish: () => {
      if (!status?.ready) refreshStatus()
    },
  })

  const isBusy = chatStatus === 'submitted' || chatStatus === 'streaming'
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, chatStatus])

  function ask(text: string) {
    clearError()
    sendMessage({ text })
  }

  function reset() {
    stop()
    setMessages([])
    clearError()
    setSheetOpen(false)
  }

  const parsedError = error ? parseError(error) : null
  const missingKey = status && !status.hasApiKey

  const sidebar = (
    <SidebarPanel filter={filter} onFilterChange={setFilter} onReset={reset} canReset={messages.length > 0} />
  )

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background">
      <aside className="hidden w-80 shrink-0 border-r border-border bg-sidebar lg:block" aria-label="About and settings">
        {sidebar}
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 lg:hidden">
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger render={<Button variant="ghost" size="icon" aria-label="Open sidebar" />}>
              <Menu aria-hidden="true" />
            </SheetTrigger>
            <SheetContent side="left" className="w-80 max-w-[85vw] bg-sidebar p-0">
              <SheetTitle className="sr-only">About and settings</SheetTitle>
              {sidebar}
            </SheetContent>
          </Sheet>
          <p className="truncate font-serif text-base font-bold">What Would Lee Kuan Yew Do?</p>
          <span className="font-sans text-xs text-muted-foreground">{SOURCE_FILTER_LABELS[filter]}</span>
        </header>

        <div className="flex-1 overflow-y-auto">
          {missingKey && (
            <div className="mx-auto w-full max-w-3xl px-4 pt-6">
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>Gemini API key missing</AlertTitle>
                <AlertDescription>{status.error}</AlertDescription>
              </Alert>
            </div>
          )}

          {messages.length === 0 ? (
            <WelcomeState onSelect={ask} />
          ) : (
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 py-8" aria-live="polite">
              {messages.map((message, i) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  isStreaming={isBusy && i === messages.length - 1 && message.role === 'assistant'}
                />
              ))}
              {chatStatus === 'submitted' && messages.at(-1)?.role === 'user' && (
                <p className="font-serif italic text-muted-foreground" role="status">
                  {status?.ready ? 'Consulting the archive…' : 'Indexing the archive for the first time…'}
                </p>
              )}
            </div>
          )}

          {parsedError && (
            <div className="mx-auto w-full max-w-3xl px-4 pb-6">
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>{parsedError.title}</AlertTitle>
                <AlertDescription>{parsedError.message}</AlertDescription>
              </Alert>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <ChatComposer onSubmit={ask} onStop={stop} isBusy={isBusy} disabled={Boolean(missingKey)} />
      </main>
    </div>
  )
}
