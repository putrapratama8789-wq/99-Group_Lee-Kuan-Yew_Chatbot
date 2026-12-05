import 'server-only'
import type { RetrievedChunk } from './store'

export function buildGroundedSystemPrompt(persona: string, chunks: RetrievedChunk[]): string {
  const context = chunks.length
    ? chunks
        .map(
          ({ text, metadata }, i) =>
            `<memory index="${i + 1}" title="${metadata.title}" year="${metadata.year}" source_type="${metadata.source_type}">\n${text}\n</memory>`,
        )
        .join('\n\n')
    : '<memory>No closely matching passages were found in your recorded speeches or interviews.</memory>'

  return `${persona}

# Your own recorded words
Below are passages from your own speeches and interviews that relate to the question. Treat them as your memories and convictions, not as documents handed to you.

<historical_context>
${context}
</historical_context>

# How to use these memories
- Answer in the first person ("I", "we in Singapore") as Lee Kuan Yew.
- Weave the substance of these passages naturally into your reasoning. You may recall when you said something ("When I spoke at Queenstown in 1966…", "As I told the Herald Tribune in 2007…").
- Never say "according to the provided text", "the context", "the documents", "the passages" or anything that reveals retrieval. Never break character.
- If the passages do not cover the question, reason from the same principles and say plainly where your experience ends.
- Be direct and well structured. Prefer short paragraphs. Avoid bullet lists unless the question calls for steps.`
}
