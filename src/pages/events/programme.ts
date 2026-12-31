export interface Programme {
  date: string
  endDay?: number
  title: string
  byline: string
  format: 'Talk' | 'Workshop' | 'Observing' | 'Hackathon' | 'Outreach'
  description: string
  poster?: string
  post?: string
  photos?: { src: string; caption: string }[]
}

export type PosterEvent = Programme & { poster: string }

export function hasPoster(event: Programme): event is PosterEvent {
  return !!event.poster
}

const indiaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' })
const monthName = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' })

export function programmeDate({ date, endDay }: Programme, showYear = true) {
  const days = Number(date.slice(-2)) + (endDay ? '–' + endDay : '')
  return days + ' ' + monthName.format(new Date(date)) + (showYear ? ' ' + date.slice(0, 4) : '')
}

export function posterUrl(poster: string) {
  return '/images/programme/' + poster + '.webp'
}

export function eventId(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')
}

export function schedule(now = new Date()) {
  const today = indiaDate.format(now)
  const end = ({date, endDay}: Programme) => endDay ? date.slice(0, 8) + String(endDay).padStart(2, '0') : date
  return {
    upcoming: programmes.filter(item => end(item) >= today).sort((a, b) => a.date.localeCompare(b.date)),
    past: programmes.filter(item => end(item) < today).sort((a, b) => end(b).localeCompare(end(a))),
  }
}

// Dates come from the programmes, not the publication dates of their Instagram posts.
// Web copies use the Drive artwork, except Cosmothon (Instagram, contact strip omitted).
export const programmes: Programme[] = [
  {
    date: '2026-12-04', endDay: 22,
    title: 'Cosmothon',
    byline: 'Cosmino, ISAAC and Deep Sky West',
    format: 'Hackathon',
    description: 'What would you build for someone observing the night sky? Cosmino invited individuals and teams of up to four to enter software, AI and machine learning, hardware or open projects. Registration closed on 12 December. Projects were due on 13 December, with final results scheduled for 22 December.',
    poster: 'cosmothon',
    post: 'cosmino.space/p/Dgjiom9ju1-',
  },
  {
    date: '2026-12-17',
    title: 'Reach for the Stars',
    byline: 'Mike Massimino · Online',
    format: 'Talk',
    description: 'What does it take to become an astronaut? Open Ideas Lab and ISAAC invited former NASA astronaut Mike Massimino to talk about his childhood dream of flying in space and the obstacles he faced along the way.',
    poster: 'massimino',
  },
  {
    date: '2026-12-04',
    title: 'Are we alone? The search for life beyond Earth',
    byline: 'Prof. Lisa Kaltenegger · Online',
    format: 'Talk',
    description: 'How could we recognise life from light years away? ISAAC and Open Ideas Lab invited Prof. Lisa Kaltenegger, director of the Carl Sagan Institute at Cornell University, to discuss the search for life on other worlds.',
    poster: 'life',
    post: 'isaac.astro.india/p/DgP1s51JRex',
  },
  {
    date: '2026-11-21',
    title: 'From gear to final image',
    byline: 'Cosmino and ISAAC · Online',
    format: 'Workshop',
    description: 'Parag Kulkarni and Jameer Manur opened the astrophotography workshop with a session on equipment and imaging techniques. Lloyd Smith took the next step, showing how to calibrate and process the images.',
    poster: 'gear',
  },
  {
    date: '2026-11-18',
    title: 'Why do we study our nearest star, the Sun?',
    byline: 'Prof. Dipankar Banerjee · Celestials, IIST',
    format: 'Talk',
    description: 'Celestials, the astronomy club at the Indian Institute of Space Science and Technology, and ISAAC invited solar physicist Prof. Dipankar Banerjee to explain what makes the Sun a particularly useful star to study.',
    poster: 'sun',
    post: 'celestials_iist/p/Dft4Wm7PAQH',
  },
  {
    date: '2026-11-16',
    title: 'Black hole pairs in merging galaxies',
    byline: 'Prof. Mousumi Das · IISc Bengaluru',
    format: 'Talk',
    description: 'When two galaxies merge, what becomes of the black holes at their centres? Prof. Mousumi Das of the Indian Institute of Astrophysics explored how observations at different wavelengths help trace these pairs. Astrae and ISAAC hosted the talk in the Old Physics Building.',
    poster: 'mergers',
    photos: [{ src: '/landing/galaxy-mergers.webp', caption: 'Prof. Mousumi Das presenting galaxy observations at IISc.' }],
  },
  {
    date: '2026-11-11',
    title: 'From radio astronomy to ecology',
    byline: 'Dr Ramana Athreya · IISER Pune',
    format: 'Talk',
    description: 'Aakashganga and ISAAC invited Dr Ramana Athreya to a discussion about his path from radio astronomy to ecology and conservation. Students could ask questions in LHC 103 or join online.',
    poster: 'ecology',
  },
  {
    date: '2026-10-17',
    title: 'Decoding gravitational waves',
    byline: 'Cosmino, ISAAC and the astronomy clubs of Pune',
    format: 'Workshop',
    description: 'How do you find the signal of a distant collision in a noisy recording? Prof. Sanjit Mitra, Dr Shivaraj Kandhasamy and Dr Abhishek Sharma introduced students to gravitational wave detection through a day of hands-on analysis with real LIGO data.',
    poster: 'ligo',
    post: 'cosmino.space/p/DedvXYGjmEd',
    photos: [
      { src: '/images/programme/ligo-class.webp', caption: 'An introduction to gravitational waves.' },
      { src: '/landing/ligo-workshop.webp', caption: 'Students at the LIGO data workshop.' },
    ],
  },
  {
    date: '2026-10-09',
    title: 'Fascinating life stories of cosmic lighthouses',
    byline: 'Prof. Avinash Deshpande · Online',
    format: 'Talk',
    description: 'A beam of radio waves sweeps past Earth with each turn of a pulsar. For World Space Week, Aakashganga at IISER Pune and ISAAC invited Prof. Avinash Deshpande to trace the lives of these rapidly spinning neutron stars.',
    poster: 'pulsars',
    post: 'aakashganga_iiserpune/p/DeRIlClN8FB',
  },
  {
    date: '2026-09-14',
    title: 'Lunar occultation of Venus',
    byline: 'Nine astronomy clubs across India',
    format: 'Observing',
    description: 'Nine clubs followed Venus as the Moon passed in front of it. Compare the wide view from Rourkela with the sequence from Tirupati. Each bright crescent in the composite marks a different position of Venus.',
    photos: [
      { src: '/images/about/rourkela.webp', caption: 'Venus beside the crescent Moon. AstroNITR, NIT Rourkela.' },
      { src: '/landing/venus.webp', caption: 'A composite by Gagan Vedhi, IIT Tirupati.' },
    ],
  },
  {
    date: '2026-08-23',
    title: 'National Space Day',
    byline: 'Club celebrations across India',
    format: 'Outreach',
    description: 'National Space Day marks the anniversary of the Chandrayaan-3 lunar landing. ISAAC collected photographs from astronomy clubs across India to show how students celebrated on their campuses.',
    post: 'isaac.astro.india/p/Ddb2-Tykzxb',
  },
  {
    date: '2026-07-22', endDay: 25,
    title: 'Astrophotography Week',
    byline: 'ISAAC and Cosmino · Online',
    format: 'Talk',
    description: 'Three evenings followed the making of an astrophotograph. Amogh Bhosekar introduced the basics on 22 July, Mandar Potdar focused on planetary imaging on 23 July and Lloyd Smith demonstrated image processing on 25 July.',
    poster: 'astrophotography',
    post: 'isaac.astro.india/p/DbD8d1FytGj',
  },
  {
    date: '2026-06-20',
    title: 'From academia to industry',
    byline: 'Arnab Sarkar · Online',
    format: 'Talk',
    description: 'What happens after a master’s degree or a PhD? Arnab Sarkar, a Cambridge PhD and analyst at Rystad Energy, discussed career paths outside academic research.',
    poster: 'industry',
    post: 'isaac.astro.india/p/DZu3NxNTqjU',
  },
  {
    // The Drive folder says 17 April. The poster and the observations both say 16 April.
    date: '2026-04-16',
    title: 'Messier Marathon',
    byline: 'Antariksh and ISAAC · Livestream',
    format: 'Observing',
    description: 'How many objects from Charles Messier’s catalogue can you observe in a single night? Antariksh and ISAAC shared live telescope views of deep-sky objects, including the Orion Nebula and the Whirlpool Galaxy.',
    poster: 'messier',
    post: 'isaac.astro.india/p/DXHaSl1E5t3',
    photos: [
      { src: '/landing/messier.webp', caption: 'The observing team with their telescope.' },
      { src: '/images/programme/cluster.webp', caption: 'A field of stars from the Messier Marathon.' },
    ],
  },
  {
    date: '2026-02-07',
    title: 'Probing the universe and fundamental physics using absorption lines',
    byline: 'Prof. R. Srianand · Online',
    format: 'Talk',
    description: 'Dark lines appear in a spectrum when light passes through gas. Prof. R. Srianand, director of the Inter-University Centre for Astronomy and Astrophysics (IUCAA), discussed what those missing wavelengths can tell us about the universe.',
    poster: 'absorption',
    post: 'isaac.astro.india/p/DUTna1rkwI4',
  },
  {
    date: '2025-11-16',
    title: 'Black holes in our universe',
    byline: 'Prof. Dhruba Saikia · Online',
    format: 'Talk',
    description: 'ISAAC invited Prof. Dhruba Saikia of the University of Bielefeld, Germany, to give an online lecture on black holes. The programme included a public livestream on ISAAC’s YouTube channel.',
    poster: 'black-holes',
    post: 'isaac.astro.india/p/DQ9pMLRE1Am',
  },
]
