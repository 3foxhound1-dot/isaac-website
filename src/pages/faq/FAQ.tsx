import { clubRegistrationUrl, photographyForumUrl } from '../../forms'
import PageQuote from '../../components/page-quote/PageQuote'
import './FAQ.css'

const questions = [
  {
    question: 'How do I find a club near me?',
    answer: <>Search the <a href="/clubs">club directory</a> by city, college or club name. Choose a result to see how to get in touch. You can also select a marker on the map to browse clubs in that area.</>,
  },
  {
    question: 'How can our club join ISAAC?',
    answer: <>Ask a club representative to complete the <a href={clubRegistrationUrl} target="_blank" rel="noopener noreferrer">club registration form</a>. If your club already has an account, use <a href="/login?role=club">Club sign in</a>.</>,
  },
  {
    question: 'Can I take part without a campus club?',
    answer: <>You can browse <a href="/events">ISAAC events</a> and view the <a href="/gallery">photography gallery</a> without signing in. Check the organiser’s announcement for who can attend each event.</>,
  },
  {
    question: 'Where can I find the next talk or workshop?',
    answer: <>We post confirmed dates on the <a href="/events">Events page</a>. You can also search past events by year, format or speaker to find photographs, posters and original announcements.</>,
  },
  {
    question: 'How can I share my astrophotography?',
    answer: <>Join the <a href={photographyForumUrl} target="_blank" rel="noopener noreferrer">ISAAC Astrophotography Forum</a> to share observations and discuss how you captured them with other photographers.</>,
  },
  {
    question: 'How do I correct a club listing?',
    answer: <>Email <a href="mailto:isaac.astro.india@gmail.com">isaac.astro.india@gmail.com</a> with your club’s name, institution and the change you’d like us to make. For a new logo, include a clear image or a link to the original.</>,
  },
]

export default function FAQ() {
  return (
    <main className="isaac-faq">
      <header>
        <h1>Frequently asked questions</h1>
        <figure>
          <img src="/images/cassini-saturn.jpg" alt="Cassini’s view of Saturn and its rings backlit by the Sun" />
          <figcaption>Saturn from Cassini. Courtesy NASA/JPL-Caltech/Space Science Institute.</figcaption>
        </figure>
      </header>
      <section aria-label="Questions and answers">
        {questions.map(({ question, answer }) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
        <p>Still have a question? <a href="mailto:isaac.astro.india@gmail.com">Email ISAAC</a></p>
      </section>
      <PageQuote id="faq" className="faq-quote" accent="#abc9ec" />
    </main>
  )
}
