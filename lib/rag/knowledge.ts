import 'server-only'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { DocumentMetadata, SourceType } from './types'

const ROOT = process.cwd()

export const KNOWLEDGE_SOURCES = [
  {
    text: 'data/lky-iht-interview-2007.txt',
    meta: 'data/lky-iht-interview-2007.meta.json',
  },
  {
    text: 'data/lky-queenstown-speech-1966.txt',
    meta: 'data/lky-queenstown-speech-1966.meta.json',
  },
] as const

export const PERSONA_PROMPT_PATH = 'prompts/lky-persona-prompt.txt'

export interface LoadedDocument {
  text: string
  metadata: DocumentMetadata
}

function stripComments(raw: string): string {
  return raw
    .split(/\r?\n/)
    .filter((line) => !line.trimStart().startsWith('#!'))
    .join('\n')
    .trim()
}

function isSourceType(value: unknown): value is SourceType {
  return value === 'interview' || value === 'speech'
}

function parseMetadata(raw: string, file: string): DocumentMetadata {
  const json: Record<string, unknown> = JSON.parse(raw)
  const { document_id, source_type, title, date, year, location, themes, occasion } = json

  if (typeof document_id !== 'string' || !isSourceType(source_type) || typeof title !== 'string') {
    throw new Error(`Invalid metadata in ${file}: document_id, source_type ("interview" | "speech") and title are required.`)
  }

  return {
    document_id,
    source_type,
    title,
    date: typeof date === 'string' ? date : '',
    year: typeof year === 'number' ? year : Number(year) || 0,
    location: typeof location === 'string' ? location : '',
    themes: Array.isArray(themes) ? themes.filter((t): t is string => typeof t === 'string') : [],
    ...(typeof occasion === 'string' ? { occasion } : {}),
  }
}

export async function loadKnowledgeDocuments(): Promise<LoadedDocument[]> {
  return Promise.all(
    KNOWLEDGE_SOURCES.map(async (source) => {
      const [rawText, rawMeta] = await Promise.all([
        readFile(path.join(ROOT, source.text), 'utf8'),
        readFile(path.join(ROOT, source.meta), 'utf8'),
      ])
      return { text: stripComments(rawText), metadata: parseMetadata(rawMeta, source.meta) }
    }),
  )
}

const SYSTEM_HEADING = /^##\s+AI System Prompt \(Full\)\s*$/im

let cachedPersona: string | undefined

export async function loadPersonaSystemPrompt(): Promise<string> {
  if (cachedPersona && process.env.NODE_ENV === 'production') return cachedPersona

  const raw = stripComments(await readFile(path.join(ROOT, PERSONA_PROMPT_PATH), 'utf8'))
  const match = SYSTEM_HEADING.exec(raw)

  let section = raw
  if (match) {
    const after = raw.slice(match.index + match[0].length)
    const nextHeading = after.search(/^##\s+/m)
    section = (nextHeading === -1 ? after : after.slice(0, nextHeading)).trim()
  }

  cachedPersona = section
  return section
}
