import { type Project } from '@/lib/tools-and-research'

export const sectionLabel =
  'text-[length:calc(var(--fs)*.86)] font-semibold leading-[1.3] tracking-[.06em] uppercase text-[#bdbdbd]'
export function Why({ text, left = false }: { text: string; left?: boolean }) {
  const parts = /^(.+?[.?!])\s+([\s\S]+)$/.exec(text)
  return (
    <p
      className={
        left
          ? 'font-instrumental mt-[1.1em] text-[length:calc(var(--fs)*1.45)] leading-[1.28] text-balance [@media(max-height:960px)]:text-[length:calc(var(--fs)*1.3)]'
          : 'font-instrumental text-[length:calc(var(--fs)*.94)] leading-[1.72] text-pretty'
      }
    >
      <b className="font-normal text-[#fafafa]">{parts?.[1] ?? text}</b>
      {parts && ' ' + parts[2]}
    </p>
  )
}

function Section({
  title,
  children,
  style = '',
}: {
  title: string
  children: React.ReactNode
  style?: string
}) {
  return (
    <section
      className={
        'border-t px-(--px) py-(--py) first:border-0 last:border-b ' + style
      }
    >
      <h4 className={sectionLabel + ' mb-[1.6em]'}>{title}</h4>
      {children}
    </section>
  )
}
export function ToolDetails({ project: p }: { project: Project }) {
  return (
    <div
      data-details
      className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain pb-(--py) text-[#a9a9a9] [scrollbar-color:#2e2e2e_transparent] [scrollbar-width:thin]"
    >
      <Section title="What it does">
        {p.summary && (
          <p className="font-instrumental mb-[.8em] text-[length:calc(var(--fs)*1.7)] leading-[1.2] text-pretty text-[#fafafa]">
            {p.summary}
          </p>
        )}
        {p.body.map((text) => (
          <p
            key={text}
            className="text-[length:calc(var(--fs)*.94)] leading-[1.72] [&+p]:mt-[1em]"
          >
            {text}
          </p>
        ))}
      </Section>
      {p.why && (
        <Section title="Why we built it" style="min-[1200px]:hidden">
          <Why text={p.why} />
        </Section>
      )}
      {!!p.how.length && (
        <Section title="How it works">
          <ol className="relative grid gap-[calc(var(--fs)*1.5)] py-[.2em] pl-[calc(var(--fs)*2.6)] before:absolute before:inset-y-0 before:left-2 before:w-0.5 before:bg-[#aaa]">
            {p.how.map((item, i) => (
              <li
                key={item}
                className="font-instrumental relative grid grid-cols-[1.6em_minmax(0,1fr)] text-[length:calc(var(--fs)*1.3)] leading-[1.4] tracking-[-.01em] text-[#f2f2f2] before:absolute before:top-[calc(.7em-9px)] before:left-[calc(var(--fs)*-2.6)] before:size-[18px] before:rounded-full before:bg-[#121212] before:shadow-[inset_0_0_0_3px_#eee]"
              >
                <span className="text-[#a9a9a9]">{'abcdefghij'[i]}.</span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </Section>
      )}
      {!!p.features.length && (
        <Section title="What you get" style="pb-0!">
          <div className="-mx-(--px) grid grid-cols-2 border-t max-[700px]:grid-cols-1">
            {p.features.map(({ title, text }) => (
              <div
                key={title}
                className="min-w-0 [--sl:1.4em] [--sr:1.4em] odd:[--sl:var(--px)] last:odd:col-span-full last:odd:[--sr:var(--px)] even:border-l even:[--sr:var(--px)] nth-[n+3]:border-t max-[700px]:border-l-0! max-[700px]:[--sl:var(--px)] max-[700px]:[--sr:var(--px)] max-[700px]:not-first:border-t"
              >
                <b className="block border-b py-[1.05em] pr-(--sr) pl-(--sl) text-[length:calc(var(--fs)*.8)] leading-[1.4] font-semibold tracking-[.02em] text-[#e6e6e6] uppercase">
                  {title}
                </b>
                <p className="pt-[1.15em] pr-(--sr) pb-[1.6em] pl-(--sl) text-[length:calc(var(--fs)*.86)] leading-[1.7] text-[#8f8f8f]">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </Section>
      )}
      {p.limit && (
        <Section title="Limits">
          <p className="flex items-start gap-[.9em] border border-[#454545]! bg-[#191919] px-[1.3em] py-[1.05em] text-[length:calc(var(--fs)*.9)] leading-[1.6]">
            <svg
              aria-hidden
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.15"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mt-[.3em] size-[1em] shrink-0 text-[#e8361b]"
            >
              <path d="M8 1.5 14.5 8 8 14.5 1.5 8zM8 5.3v3.4M8 10.7v.2" />
            </svg>
            <span>{p.limit}</span>
          </p>
        </Section>
      )}
      {!!p.faq.length && (
        <Section title="Questions" style="pb-0!">
          <div className="-mx-(--px)">
            {p.faq.map(({ q, a }) => (
              <details key={q} className="group border-t">
                <summary className="grid min-h-[calc(var(--fs)*4.4)] cursor-pointer list-none grid-cols-[minmax(0,1fr)_calc(var(--fs)*4.4)] transition-colors hover:bg-[#191919] [&::-webkit-details-marker]:hidden">
                  <span className="self-center py-[1.3em] pr-[1.4em] pl-(--px) text-[length:calc(var(--fs)*.94)] leading-[1.45] font-medium text-[#e6e6e6]">
                    {q}
                  </span>
                  <i
                    aria-hidden
                    className="grid place-items-center border-l before:col-start-1 before:row-start-1 before:h-0.5 before:w-3.5 before:bg-[#8f8f8f] after:col-start-1 after:row-start-1 after:h-0.5 after:w-3.5 after:rotate-90 after:bg-[#8f8f8f] after:transition-transform after:duration-250 group-open:after:rotate-0"
                  />
                </summary>
                <p className="pt-[.35em] pr-[calc(var(--fs)*4.4+1.4em)] pb-[2em] pl-(--px) text-[length:calc(var(--fs)*.9)] leading-[1.8]">
                  {a}
                </p>
              </details>
            ))}
          </div>
        </Section>
      )}
      {!!p.links.length && (
        <Section title="Links">
          <ul className="flex flex-wrap gap-2.5">
            {p.links.map(({ label, url }) => (
              <li key={url}>
                <a
                  className="inline-flex items-center border px-[1.05em] py-[.75em] text-[length:calc(var(--fs)*.86)] font-medium text-[#fafafa] transition-colors hover:border-[#fafafa]! hover:bg-[#fafafa] hover:text-[#0a0a0a]"
                  href={url}
                  target="_blank"
                  rel="noopener"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  )
}
