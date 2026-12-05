'use client'

const STARTERS = [
  {
    category: 'Geopolitics',
    prompt: 'How should a small country position itself between the United States and China?',
  },
  {
    category: 'Governance',
    prompt: 'What makes a government trustworthy enough that people will accept hard decisions?',
  },
  {
    category: 'Youth & Discipline',
    prompt: 'What would you tell young people today who feel entitled to comfort without effort?',
  },
  {
    category: 'Life Decisions',
    prompt: 'I am choosing between a safe job and a risky venture abroad. How would you think it through?',
  },
] as const

export function WelcomeState({ onSelect }: { onSelect: (prompt: string) => void }) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 py-10 md:py-16">
      <div className="flex flex-col gap-4 border-b border-border pb-8">
        <p className="font-sans text-xs font-semibold uppercase tracking-widest text-primary">In His Own Words</p>
        <h1 className="font-serif text-4xl font-black leading-tight text-balance md:text-5xl">
          What Would Lee Kuan Yew Do?
        </h1>
        <p className="max-w-2xl font-serif text-lg font-light italic leading-relaxed text-pretty text-muted-foreground">
          {
            '“We have to make a living. Nobody owes us a living.” Put your question to a simulation grounded in his 1966 Queenstown speech and his 2007 interview with the International Herald Tribune.'
          }
        </p>
      </div>

      <section aria-labelledby="starters-heading" className="flex flex-col gap-4">
        <h2 id="starters-heading" className="font-sans text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Begin with a question
        </h2>
        <ul className="grid gap-px overflow-hidden rounded-sm border border-border bg-border sm:grid-cols-2">
          {STARTERS.map((starter) => (
            <li key={starter.category} className="flex">
              <button
                type="button"
                onClick={() => onSelect(starter.prompt)}
                className="group flex w-full flex-col gap-3 bg-card p-5 text-left transition-colors hover:bg-secondary focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
              >
                <span className="font-sans text-xs font-semibold uppercase tracking-widest text-primary">
                  {starter.category}
                </span>
                <span className="font-serif text-base leading-relaxed text-pretty group-hover:underline group-hover:decoration-primary group-hover:underline-offset-4">
                  {starter.prompt}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
