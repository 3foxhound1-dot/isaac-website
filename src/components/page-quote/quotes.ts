export type PageQuoteId =
  | 'about'
  | 'clubs'
  | 'events'
  | 'gallery'
  | 'publications'
  | 'team'
  | 'faq'
  | 'privacy'
  | 'terms'
  | 'login'
  | 'notFound'
  | 'clubProfile'
  | 'userProfile'
  | 'onboarding'
  | 'dashboard'

export interface PageQuoteEntry {
  id: PageQuoteId
  author: string
  portrait: string
  portraitPosition: string
  quote: string
  work?: string
  attributionPrefix?: string
  attributionSuffix?: string
  sourceUrl?: string
  /** Displayed quietly beneath the citation when the portrait license requires inline credit. */
  inlinePortraitCredit?: string
  inlinePortraitLicenseUrl?: string
  inlinePortraitLicenseLabel?: string
  /** Full credit line for the footer Artwork credits dialog. */
  creditLine: string
  creditSourceUrl: string
  long?: boolean
}

export const PAGE_QUOTES: Record<PageQuoteId, PageQuoteEntry> = {
  about: {
    id: 'about',
    author: 'Konstantin Tsiolkovsky',
    portrait: '/images/quotes/konstantin-tsiolkovsky.jpg',
    portraitPosition: '50% 24%',
    quote:
      '“A planet is the cradle of mind, but one cannot live in a cradle forever.”',
    attributionPrefix: 'Konstantin Tsiolkovsky, ',
    work: 'The Exploration of Cosmic Space by Means of Reaction Devices',
    attributionSuffix: ' (1911; literal translation)',
    creditLine: 'Nikolai Alexandrovich Mozhaykin, Konstantin Tsiolkovsky (1934), Public Domain via Wikimedia Commons (cropped, grayscale).',
    creditSourceUrl: 'https://commons.wikimedia.org/wiki/File:Konstantin_Tsiolkovsky_in_1934_(by_N.A.Mozhaykin).jpg',
  },
  clubs: {
    id: 'clubs',
    author: 'Galileo Galilei',
    portrait: '/images/quotes/galileo-galilei.jpg',
    portraitPosition: '50% 22%',
    quote:
      '“The Galaxy is nothing else but a mass of innumerable stars planted together in clusters. Upon whatever part of it you direct the telescope straightway a vast crowd of stars presents itself to view; many of them are tolerably large and extremely bright, but the number of small ones is quite beyond determination.”',
    attributionPrefix: 'Galileo Galilei, ',
    work: 'Sidereus Nuncius',
    attributionSuffix: ' (1610; tr. Edward Stafford Carlos)',
    creditLine: 'Justus Sustermans, Portrait of Galileo Galilei (1635), Uffizi Gallery, Public Domain via Wikimedia Commons.',
    creditSourceUrl: 'https://commons.wikimedia.org/wiki/File:Justus_Sustermans_-_Portrait_of_Galileo_Galilei_(Uffizi).jpg',
    long: true,
  },
  events: {
    id: 'events',
    author: 'William Herschel',
    portrait: '/images/quotes/william-herschel.jpg',
    portraitPosition: '50% 24%',
    quote:
      '“I have looked further into space than ever human being did before me. I have observed stars, of which the light, it can be proved, must take two millions of years to reach this earth.”',
    attributionPrefix: 'William Herschel, conversation with Thomas Campbell (1813), in ',
    work: 'Life and Letters of Thomas Campbell',
    attributionSuffix: ' (1849)',
    creditLine: 'Lemuel Francis Abbott, Portrait of William Herschel (1785), Public Domain via Wikimedia Commons.',
    creditSourceUrl: 'https://commons.wikimedia.org/wiki/File:William_Herschel01.jpg',
    long: true,
  },
  gallery: {
    id: 'gallery',
    author: 'John Archibald Wheeler',
    portrait: '/images/quotes/john-archibald-wheeler.jpg',
    portraitPosition: '50% 22%',
    quote:
      '“Spacetime tells matter how to move; matter tells spacetime how to curve.”',
    attributionPrefix: 'John Archibald Wheeler (with Kenneth W. Ford), ',
    work: 'Geons, Black Holes, and Quantum Foam',
    attributionSuffix: ' (1998)',
    inlinePortraitCredit: 'Portrait: AIP Emilio Segrè Visual Archives.',
    creditLine: 'Credit: AIP Emilio Segrè Visual Archives (cropped, grayscale).',
    creditSourceUrl: 'https://repository.aip.org/portrait-john-archibald-wheeler-4',
  },
  publications: {
    id: 'publications',
    author: 'Annie Jump Cannon',
    portrait: '/images/quotes/annie-jump-cannon.jpg',
    portraitPosition: '50% 26%',
    quote:
      '“There is romance in science! What more appealing to the imagination than the fact that these dark lines in star light bring us messages as to what the stars are, how they are traveling, and how far away they are.”',
    attributionPrefix: 'Annie Jump Cannon, “Astronomical Adventures,” ',
    work: 'Radcliffe Quarterly',
    attributionSuffix: ' (May 1931)',
    creditLine: 'New York World-Telegram and the Sun, Annie Jump Cannon (1922), Library of Congress, Public Domain via Wikimedia Commons.',
    creditSourceUrl: 'https://commons.wikimedia.org/wiki/File:Annie_Jump_Cannon_1922_Portrait.jpg',
    long: true,
  },
  team: {
    id: 'team',
    author: 'Maria Mitchell',
    portrait: '/images/quotes/maria-mitchell.jpg',
    portraitPosition: '50% 26%',
    quote:
      '“When we are chafed and fretted by small cares, a look at the stars will show us the littleness of our own interests.”',
    attributionPrefix: 'Maria Mitchell, ',
    work: 'Maria Mitchell: Life, Letters, and Journals',
    attributionSuffix: ' (1896)',
    creditLine: 'Nantucket Historical Association, Maria Mitchell portrait, No known copyright restrictions via Flickr Commons / Wikimedia Commons.',
    creditSourceUrl: 'https://commons.wikimedia.org/wiki/File:Maria_Mitchell_portrait.jpg',
  },
  faq: {
    id: 'faq',
    author: 'Vera Rubin',
    portrait: '/images/quotes/vera-rubin.jpg',
    portraitPosition: '58% 20%',
    quote:
      '“In a spiral galaxy, the ratio of dark-to-light matter is about a factor of ten. That’s probably a good number for the ratio of our ignorance-to-knowledge. We’re out of kindergarten, but only in about third grade.”',
    attributionPrefix: 'Vera Rubin, Henry Norris Russell Lecture, ',
    work: 'The Astrophysical Journal',
    attributionSuffix: ' (1995)',
    inlinePortraitCredit: 'Portrait: Mark Godfrey, courtesy of AIP Emilio Segrè Visual Archives, Gift of Vera Rubin.',
    creditLine: 'Photograph by Mark Godfrey, courtesy of AIP Emilio Segrè Visual Archives, Gift of Vera Rubin (cropped, grayscale).',
    creditSourceUrl: 'https://repository.aip.org/node/111858',
    long: true,
  },
  privacy: {
    id: 'privacy',
    author: 'Jayant Vishnu Narlikar',
    portrait: '/images/quotes/jayant-narlikar.jpg',
    portraitPosition: '50% 30%',
    quote:
      '“No branch of science can claim to have a bigger area of interest than cosmology, for cosmology is the study of the universe; and the universe by definition contains everything.”',
    attributionPrefix: 'Jayant Vishnu Narlikar, ',
    work: 'An Introduction to Cosmology',
    attributionSuffix: ' (1983)',
    inlinePortraitCredit: 'Portrait: Biswarup Ganguly, ',
    inlinePortraitLicenseUrl: 'https://creativecommons.org/licenses/by/3.0',
    inlinePortraitLicenseLabel: 'CC BY 3.0',
    creditLine: 'Photo by Biswarup Ganguly, CC BY 3.0 via Wikimedia Commons (cropped, grayscale).',
    creditSourceUrl: 'https://commons.wikimedia.org/wiki/File:Jayant_Vishnu_Narlikar_-_Kolkata_2007-03-20_07324.jpg',
    long: true,
  },
  terms: {
    id: 'terms',
    author: 'Stephen Hawking',
    portrait: '/images/quotes/stephen-hawking.jpg',
    portraitPosition: '36% 44%',
    quote:
      '“We live in a universe governed by rational laws that we can discover and understand. Look up at the stars, and not down at your feet. Try to make sense of what you see, and wonder about what makes the universe exist. Be curious.”',
    attributionPrefix: 'Stephen Hawking, London 2012 Paralympic Games Opening Ceremony (29 August 2012)',
    creditLine: 'NASA / Paul Alers (2008), Public Domain via Wikimedia Commons.',
    creditSourceUrl: 'https://images.nasa.gov/details/200804210005HQ',
    long: true,
  },
  login: {
    id: 'login',
    author: 'Fred Hoyle',
    portrait: '/images/quotes/fred-hoyle.jpg',
    portraitPosition: '50% 24%',
    quote:
      '“Space isn’t remote at all. It’s only an hour’s drive away if your car could go straight upwards.”',
    attributionPrefix: 'Fred Hoyle, ',
    work: 'The Observer',
    attributionSuffix: ' (9 September 1979)',
    inlinePortraitCredit: 'Portrait: Woodruff T. Sullivan III, NRAO/AUI/NSF Archives, ',
    inlinePortraitLicenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    inlinePortraitLicenseLabel: 'CC BY 4.0',
    creditLine: 'Photo by Woodruff T. Sullivan III, NRAO/AUI/NSF Archives, Sullivan Collection (CC BY 4.0 via Wikimedia Commons; cropped, grayscale).',
    creditSourceUrl: 'https://commons.wikimedia.org/wiki/File:Fred_Hoyle.jpg',
  },
  notFound: {
    id: 'notFound',
    author: 'Arthur C. Clarke',
    portrait: '/images/quotes/arthur-c-clarke.jpg',
    portraitPosition: '50% 22%',
    quote:
      '“Two possibilities exist: either we are alone in the Universe or we are not. Both are equally terrifying.”',
    attributionPrefix: 'Commonly attributed to Arthur C. Clarke',
    sourceUrl: 'https://quoteinvestigator.com/2021/10/14/alone/',
    creditLine: 'Amy Marash, Arthur C. Clarke (2005), Public Domain via Wikimedia Commons (cropped, grayscale).',
    creditSourceUrl: 'https://commons.wikimedia.org/wiki/File:Arthur_C._Clarke_sm.jpg',
  },
  clubProfile: {
    id: 'clubProfile',
    author: 'Jocelyn Bell Burnell',
    portrait: '/images/quotes/jocelyn-bell-burnell.jpg',
    portraitPosition: '50% 58%',
    quote:
      '“My eureka moment was in the dead of night, the early hours of the morning, on a cold, cold night, and my feet were so cold, they were aching. But when the result poured out of the charts, you just forget all that. You realize instantly how significant this is—what it is you’ve really landed on—and it’s great!”',
    attributionPrefix: 'Jocelyn Bell Burnell, BBC TV, ',
    work: 'Journeys in Time and Space: Invisible Universe',
    attributionSuffix: ' (2001)',
    inlinePortraitCredit: 'Portrait: AIP Emilio Segrè Visual Archives, John Irwin Slide Collection.',
    creditLine: 'Credit: AIP Emilio Segrè Visual Archives, John Irwin Slide Collection (cropped, grayscale).',
    creditSourceUrl: 'https://repository.aip.org/bell-burnell-aas-meeting',
    long: true,
  },
  userProfile: {
    id: 'userProfile',
    author: 'Richard P. Feynman',
    portrait: '/images/quotes/richard-feynman.jpg',
    portraitPosition: '50% 24%',
    quote:
      '“Poets say science takes away from the beauty of the stars—mere globs of gas atoms. Nothing is ‘mere.’ I too can see the stars on a desert night, and feel them. But do I see less or more? The vastness of the heavens stretches my imagination—stuck on this carousel my little eye can catch one-million-year-old light.”',
    attributionPrefix: 'Richard P. Feynman, ',
    work: 'The Feynman Lectures on Physics',
    attributionSuffix: ', Vol. I, Ch. 3 (1963)',
    sourceUrl: 'https://www.feynmanlectures.caltech.edu/I_03.html',
    creditLine: 'The Big T (1986), California Institute of Technology, Public Domain via Wikimedia Commons.',
    creditSourceUrl: 'https://commons.wikimedia.org/wiki/File:Richard_Feynman_1988.png',
    long: true,
  },
  onboarding: {
    id: 'onboarding',
    author: 'Georges Lemaître',
    portrait: '/images/quotes/georges-lemaitre.jpg',
    portraitPosition: '50% 26%',
    quote:
      '“If the world has begun with a single quantum, the notions of space and time would altogether fail to have any meaning at the beginning; they would only begin to have a sensible meaning when the original quantum had been divided into a sufficient number of quanta. If this suggestion is correct, the beginning of the world happened a little before the beginning of space and time.”',
    attributionPrefix: 'Georges Lemaître, ',
    work: 'Nature',
    attributionSuffix: ', Vol. 127 (1 May 1931)',
    creditLine: 'Georges Lemaître portrait (1930), Public Domain via Wikimedia Commons.',
    creditSourceUrl: 'https://commons.wikimedia.org/wiki/File:GLemaitre30.jpg',
    long: true,
  },
  dashboard: {
    id: 'dashboard',
    author: 'Subrahmanyan Chandrasekhar',
    portrait: '/images/quotes/subrahmanyan-chandrasekhar.jpg',
    portraitPosition: '50% 28%',
    quote:
      '“Macroscopic objects, as we see them all around us, are governed by a variety of forces, derived from a variety of approximations to a variety of physical theories. In contrast, the only elements in the construction of black holes are our basic concepts of space and time. They are, thus, almost by definition, the most perfect macroscopic objects there are in the universe.”',
    attributionPrefix: 'Subrahmanyan Chandrasekhar, Nobel Lecture (8 December 1983)',
    sourceUrl: 'https://www.nobelprize.org/prizes/physics/1983/chandrasekhar/lecture/',
    inlinePortraitCredit: 'Portrait: AIP Emilio Segrè Visual Archives, Gift of Kameshwar Wali.',
    creditLine: 'Credit: AIP Emilio Segrè Visual Archives, Gift of Kameshwar Wali (cropped, grayscale).',
    creditSourceUrl: 'https://repository.aip.org/portrait-chandrasekhar',
    long: true,
  },
}

export const PORTRAIT_CREDITS = Object.values(PAGE_QUOTES).map((entry) => ({
  author: entry.author,
  creditLine: entry.creditLine,
  sourceUrl: entry.creditSourceUrl,
}))
