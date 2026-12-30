import PolicyPage from '../../components/PolicyPage'
import './Privacy.css'

const sections = [
  {
    title: 'Who we are',
    content: [
      'The Indian Synergy of Astronomy and Astrophysics Clubs (ISAAC) is a student-led network of astronomy clubs in India.',
      'We do not sell, rent or broker personal information, student email addresses or observation data to advertisers or data brokers.',
    ],
  },
  {
    title: 'Information you share',
    content: [
      'You can browse the directory, events and gallery without an account. Other features use information you supply.',
    ],
    bullets: [
      { label: 'Club directory', text: 'Listings can show a club’s name, logo, campus, city, state, club email address, website and social links. The globe uses approximate locations for the submitted directory.' },
      { label: 'Accounts', text: 'Sign-in and profile forms use information such as your email address, name, username and institution. Club applications may also include contact details for representatives and faculty.' },
      { label: 'Newsletter', text: 'The subscription form saves your email address and subscription details for Echoes in the Void.' },
    ],
  },
  {
    title: 'Cookies and browser storage',
    content: [
      'The site saves your cookie choice in a cookie and in local storage. The cookie lasts one year. The local copy stays until you clear site data.',
      'The site also uses browser storage for sign-in sessions, account information, cached club profiles and preferences such as whether you have seen the opening sequence. Clearing site data can sign you out.',
      'The site uses screen size and device capabilities to adjust animations and graphics.',
    ],
  },
  {
    title: 'Services the site uses',
    content: [
      'ISAAC uses Supabase for accounts, database records and file storage. The optional street and satellite maps use MapTiler. The day and night globe uses images served with this website.',
      'Club registration and photography forum links open Google Forms. Check the destination and the information requested before submitting a form.',
    ],
  },
  {
    title: 'Access and changes',
    content: [
      'You can edit your profile in your account settings. To request a copy of your information, correct a club listing or request account deletion, contact ISAAC. Include the account or club name and the change you need.',
    ],
  },
  {
    title: 'Contact',
    content: ['For privacy questions, data requests or concerns about the website, email the ISAAC team.'],
  },
]

export default function Privacy() {
  return <PolicyPage title="Privacy policy" sections={sections} related="/terms" />
}
