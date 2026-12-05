'use client'

import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { ArrowUp, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ChatComposerProps {
  onSubmit: (text: string) => void
  onStop: () => void
  isBusy: boolean
  disabled?: boolean
}

const MAX_HEIGHT = 200

export function ChatComposer({ onSubmit, onStop, isBusy, disabled }: ChatComposerProps) {
  const [value, setValue] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  function resize() {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`
  }

  function submit() {
    const text = value.trim()
    if (!text || isBusy || disabled) return
    onSubmit(text)
    setValue('')
    requestAnimationFrame(resize)
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    submit()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.shiftKey) return
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    submit()
  }

  return (
    <div className="border-t border-border bg-background px-4 pb-4 pt-3">
      <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-3xl flex-col gap-2">
        <div className="flex items-end gap-2 rounded-sm border border-border bg-card p-2 focus-within:border-foreground">
          <label htmlFor="lky-question" className="sr-only">
            Ask Lee Kuan Yew a question
          </label>
          <textarea
            id="lky-question"
            ref={textareaRef}
            value={value}
            rows={1}
            maxLength={4000}
            onChange={(e) => {
              setValue(e.target.value)
              resize()
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ask about leadership, geopolitics, discipline, or a hard decision…"
            className="max-h-52 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 font-sans text-base leading-relaxed text-foreground outline-none placeholder:text-muted-foreground"
          />
          {isBusy ? (
            <Button type="button" size="icon" variant="outline" onClick={onStop} aria-label="Stop generating">
              <Square className="fill-current" aria-hidden="true" />
            </Button>
          ) : (
            <Button type="submit" size="icon" disabled={!value.trim() || disabled} aria-label="Send question">
              <ArrowUp aria-hidden="true" />
            </Button>
          )}
        </div>
        <p className="text-center font-sans text-xs italic text-muted-foreground">
          AI simulation grounded in historical speeches & interviews (1966, 2007) via Gemini & LangChain.
        </p>
      </form>
    </div>
  )
}
