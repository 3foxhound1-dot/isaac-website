import type { CSSProperties } from 'react'
import { PAGE_QUOTES, type PageQuoteId } from './quotes'
import './PageQuote.css'

interface PageQuoteProps {
  id: PageQuoteId
  /** Wraps the quote in a full-width editorial band aligned to the site measure. */
  band?: boolean
  /** Background tone when rendered as a standalone band. */
  surface?: 'transparent' | 'ink' | 'deep'
  /** Optional override for pages whose visual accent differs from --page-accent. */
  accent?: string
  className?: string
}

export default function PageQuote({
  id,
  band = false,
  surface = 'transparent',
  accent,
  className,
}: PageQuoteProps) {
  const entry = PAGE_QUOTES[id]

  const citation = (
    <>
      {entry.attributionPrefix}
      {entry.work && <cite>{entry.work}</cite>}
      {entry.attributionSuffix}
    </>
  )

  const style: CSSProperties = {
    ...( { '--quote-pos': entry.portraitPosition } as CSSProperties ),
    ...(accent ? ({ '--quote-accent': accent } as CSSProperties) : {}),
  }

  const figure = (
    <figure
      id={`quote-${entry.id}`}
      className={`page-quote${entry.long ? ' page-quote--long' : ''}${className ? ` ${className}` : ''}`}
      style={style}
    >
      <img
        src={entry.portrait}
        width={400}
        height={600}
        alt={entry.author}
        loading="lazy"
        decoding="async"
      />
      <blockquote cite={entry.sourceUrl}>{entry.quote}</blockquote>
      <figcaption>
        {entry.sourceUrl ? (
          <a href={entry.sourceUrl} target="_blank" rel="noopener noreferrer">
            {citation}
          </a>
        ) : (
          citation
        )}
        {entry.inlinePortraitCredit && (
          <span className="page-quote-credit">
            {entry.inlinePortraitCredit}
            {entry.inlinePortraitLicenseUrl && entry.inlinePortraitLicenseLabel && (
              <a
                href={entry.inlinePortraitLicenseUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {entry.inlinePortraitLicenseLabel}
              </a>
            )}
          </span>
        )}
      </figcaption>
    </figure>
  )

  if (!band) return figure

  return (
    <div className="page-quote-band" data-surface={surface}>
      <div className="page-quote-measure">{figure}</div>
    </div>
  )
}
