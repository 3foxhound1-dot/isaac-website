import PolicyPage from '../../components/PolicyPage'
import './Terms.css'

const sections = [
  {
    title: 'Using ISAAC',
    content: [
      'By accessing the Indian Synergy of Astronomy & Astrophysics Clubs (ISAAC) digital infrastructure, collegiate society rosters, observational datasets, or participating in national star parties, you agree to uphold this Alliance Code of Conduct.',
      'ISAAC is governed as an egalitarian, non-profit academic collective. Access to our national directory, celestial coordinates, and computational resources is provided without commercial tariff, under the express condition that members respect academic attribution and student safety.',
    ],
  },
  {
    title: 'Club affiliation',
    content: [
      'Student astronomy societies, collegiate physics councils, and amateur observation groups applying for certified chapter status agree to maintain strict institutional veracity:',
    ],
    bullets: [
      {
        label: 'Verifiable Affiliation:',
        text: 'Provide authenticated educational institution details, recognized faculty advisor endorsements, or official student union accreditation.',
      },
      {
        label: 'Designated Council Contacts:',
        text: 'Maintain active student executive points of contact (President, Secretary, Observation Lead) responsive to federation dispatches.',
      },
      {
        label: 'Democratic Access:',
        text: 'Conduct telescope sessions, dark-sky camps, and lecture symposiums free from socio-economic bias, hazing, or entry gatekeeping.',
      },
      {
        label: 'Accurate Event Reporting:',
        text: 'Ensure all registered stargazing events, workshops, and transit observations reflect genuine schedules and accurate public safety guidelines.',
      },
    ],
  },
  {
    title: 'Licences and photography',
    content: [
      'Scientific discoveries, astronomical processing pipelines, and educational modules published across the ISAAC platform are preserved for public benefit:',
    ],
    bullets: [
      {
        label: 'Open-Source Tooling (MIT):',
        text: 'Calibration scripts, photometer drivers, tracking utilities, and CAD blueprints for DIY Dobsonian mounts are released under the MIT Open Source License.',
      },
      {
        label: 'Creative Commons (CC BY-NC 4.0):',
        text: 'Observational essays, sky maps, planetary ephemeris logs, and educational lecture decks may be shared and adapted for non-commercial pedagogical study with proper attribution.',
      },
      {
        label: 'Astrophotography Rights:',
        text: 'Photographers retain 100% intellectual copyright over raw and processed astrophotographs submitted to the gallery, granting ISAAC a non-exclusive license to feature them in non-profit publications.',
      },
    ],
  },
  {
    title: 'Observing trips',
    content: [
      'All attendees on observing trips must adhere to the Wilderness Stargazing Code:',
    ],
    bullets: [
      {
        label: 'Strict Dark-Sky Preservation:',
        text: 'Zero white light emission within observation perimeters during astronomical twilight and night imaging windows. Red monochromatic torches only.',
      },
      {
        label: 'Ecological Leave-No-Trace:',
        text: 'Absolute prohibition of single-use non-biodegradable waste, campfire lighting near optical instruments, or disturbance of fragile high-altitude flora.',
      },
      {
        label: 'Physiological Autonomy:',
        text: 'Participants in high-altitude expeditions (above 3,000m) are personally responsible for certified medical clearance, acclimatization schedules, and extreme-cold survival gear.',
      },
    ],
  },
  {
    title: 'Community conduct',
    content: [
      'The following rules apply to use of the ISAAC website.',
    ],
    bullets: [
      {
        label: 'Zero Automated Scraping:',
        text: 'Automated extraction of student email addresses, private observatory coordinates, or bulk chapter data without prior Governing Council API authorization is strictly prohibited.',
      },
      {
        label: 'Identity Authenticity:',
        text: 'Impersonation of university astronomical chapters, research scientists, or national council officers will lead to immediate domain blacklisting.',
      },
      {
        label: 'Revocation Protocol:',
        text: 'ISAAC reserves the sovereign right to suspend chapter credentials, event broadcasting privileges, or member profiles found in violation of academic ethics.',
      },
    ],
  },
  {
    title: 'Partnerships and notices',
    content: [
      'For formal collegiate partnership agreements, academic MoUs, inter-university telescope network integration, or legal notices, contact our central secretariat:',
    ],
  },
]


export default function Terms() {
  return <PolicyPage title="Terms of service" sections={sections} related="/privacy" quote="terms" />
}
