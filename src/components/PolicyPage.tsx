import PageQuote from './page-quote/PageQuote'
import type { PageQuoteId } from './page-quote/quotes'
import './PolicyPage.css'

interface PolicySection {
  title: string
  content: string[]
  bullets?: { label: string; text: string }[]
}

function anchor(title: string) {
  return title.replaceAll(' ', '-').toLowerCase()
}

export default function PolicyPage({ title, sections, related, quote }: {
  title: string
  sections: PolicySection[]
  related: '/privacy' | '/terms'
  quote?: PageQuoteId
}) {
  return (
    <main className="isaac-policy">
      <header>
        <h1>{title}</h1>
        <nav aria-label="On this page">
          {sections.map(section => (
            <a key={section.title} href={'#' + anchor(section.title)} target="_self">{section.title}</a>
          ))}
        </nav>
      </header>
      <div>
        {sections.map(({ title, content, bullets }, index) => (
          <section key={title} id={anchor(title)} tabIndex={-1}>
            <h2>{title}</h2>
            {content.map(text => <p key={text}>{text}</p>)}
            {bullets && <dl>
              {bullets.map(({ label, text }) => (
                <div key={label}>
                  <dt>{label.replace(/:$/, '')}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>}
            {index === sections.length - 1 && <a href="mailto:isaac.astro.india@gmail.com">isaac.astro.india@gmail.com</a>}
          </section>
        ))}
        <a href={related}>{related === '/terms' ? 'Terms of service' : 'Privacy policy'} <span aria-hidden="true">→</span></a>
      </div>
      {quote && <PageQuote id={quote} className="policy-quote" />}
    </main>
  )
}
