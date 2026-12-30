export interface TeamMember {
  id: string
  name: string
  club?: string
  institution?: string
  institutionPending?: boolean
  pendingMeta?: string
  isPlaceholder?: boolean
}

export interface TeamCategory {
  id: string
  title: string
  navLabel: string
  description: string
  countLabel: string
  members: TeamMember[]
  isAlumni?: boolean
  publicationsNote?: boolean
}

export interface TeamArtwork {
  src: string
  width: number
  height: number
  alt: string
  artist: string
  title: string
  year: string
  sourceCredit: string
  descriptionPrefix: string
  descriptionCite?: string
  descriptionSuffix?: string
  loading: 'eager' | 'lazy'
}

export interface TeamBand {
  id: string
  artwork: TeamArtwork
  categories: TeamCategory[]
  showFooterLinks?: boolean
}

const IIST_INSTITUTION = 'IIST, Thiruvananthapuram'

export const TEAM_BANDS: TeamBand[] = [
  {
    id: 'core-and-web',
    artwork: {
      src: '/images/creti-jupiter.jpg',
      width: 849,
      height: 1250,
      alt: 'Observers gathered with a telescope beneath Jupiter in a painted night sky',
      artist: 'Donato Creti',
      title: 'Astronomical Observations: Jupiter',
      year: '1711',
      sourceCredit: 'Public domain via Wikimedia Commons.',
      descriptionPrefix:
        'Commissioned in 1711 by Count Luigi Ferdinando Marsili to win Pope Clement XI’s backing for Italy’s first public observatory in Bologna, this panel shows two observers studying Jupiter beneath a refractor. Miniaturist Raimondo Manzini painted the telescopic disk and Galilean moons; Creti painted the nocturnal landscape and figures.',
      loading: 'eager',
    },
    categories: [
      {
        id: 'core-team',
        title: 'Core Team',
        navLabel: 'Core Team',
        description:
          'Student organisers coordinating programmes, chapter communication and ongoing ISAAC initiatives.',
        countLabel: '7 members',
        members: [
          {
            id: 'core-jameer-manur',
            name: 'Jameer Manur',
            club: 'Antariksh',
            institution: 'IUCAA, Pune',
          },
          {
            id: 'core-susnata-chattopadhyay',
            name: 'Susnata Chattopadhyay',
            club: 'Singularity',
            institution: 'IISER Kolkata',
          },
          {
            id: 'core-ruturaj-kulkarni',
            name: 'Ruturaj Kulkarni',
            club: 'Singularity',
            institution: 'IISER Kolkata',
          },
          {
            id: 'core-sarthak-arora',
            name: 'Sarthak Arora',
            club: 'Astrae',
            institution: 'IISc Bengaluru',
          },
          {
            id: 'core-sonalika-shaw',
            name: 'Sonalika Shaw',
            club: 'Celestia',
            institution: 'Dr D. Y. Patil School of Science and Technology, Pune',
          },
          {
            id: 'core-pranjal-sengupta',
            name: 'Pranjal Sengupta',
            club: 'Niharika',
            institution: 'IACS Kolkata',
          },
          {
            id: 'core-paramveer-singh',
            name: 'Paramveer Singh',
            club: 'Celestials',
            institution: IIST_INSTITUTION,
          },
        ],
      },
      {
        id: 'web-dev',
        title: 'Web-dev Team',
        navLabel: 'Web-dev Team',
        description:
          'Students building and maintaining the ISAAC website, directory and online tools.',
        countLabel: '3 members',
        members: [
          {
            id: 'web-shravan-ghuge',
            name: 'Shravan Dnyandev Ghuge',
            pendingMeta: 'Role and club to be added',
          },
          {
            id: 'web-sai-pavani-varanasi',
            name: 'Sai Pavani Varanasi',
            club: 'Accretion',
            institution: 'Sai University, Chennai',
          },
          {
            id: 'web-paramveer-singh',
            name: 'Paramveer Singh',
            club: 'Celestials',
            institution: IIST_INSTITUTION,
          },
        ],
      },
    ],
  },
  {
    id: 'outreach-and-media',
    artwork: {
      src: '/images/team/trouvelot-great-comet-1881.jpg',
      width: 960,
      height: 1276,
      alt: 'Chromolithograph of the Great Comet of 1881 rising past a dark observatory dome',
      artist: 'Étienne Léopold Trouvelot',
      title: 'The Great Comet of 1881',
      year: '1882',
      sourceCredit: 'Public domain via Wikimedia Commons.',
      descriptionPrefix: 'Drawn on the night of 25–26 June 1881 at 1:30 a.m., this chromolithograph from ',
      descriptionCite: 'The Trouvelot Astronomical Drawings',
      descriptionSuffix:
        ' records Comet C/1881 K1 (discovered by John Tebbutt) rising past an observatory dome. Trouvelot blended naked-eye perspective with telescopic detail to make the sky legible to the public.',
      loading: 'lazy',
    },
    categories: [
      {
        id: 'social-media-outreach',
        title: 'Social Media and Outreach Team',
        navLabel: 'Social Media & Outreach',
        description:
          'Public announcements, club coordination and outreach across student astronomy societies.',
        countLabel: '3 listed · open',
        members: [
          {
            id: 'outreach-paramveer-singh',
            name: 'Paramveer Singh',
            club: 'Celestials',
            institution: IIST_INSTITUTION,
          },
          {
            id: 'outreach-pranjal-sengupta',
            name: 'Pranjal Sengupta',
            club: 'Niharika',
            institution: 'IACS Kolkata',
          },
          {
            id: 'outreach-ruturaj-kulkarni',
            name: 'Ruturaj Kulkarni',
            club: 'Singularity',
            institution: 'IISER Kolkata',
          },
          {
            id: 'outreach-slot-1',
            name: 'Name to be added',
            pendingMeta: 'Role and club to be confirmed',
            isPlaceholder: true,
          },
          {
            id: 'outreach-slot-2',
            name: 'Name to be added',
            pendingMeta: 'Role and club to be confirmed',
            isPlaceholder: true,
          },
        ],
      },
      {
        id: 'media-designing',
        title: 'Media Designing',
        navLabel: 'Media Designing',
        description:
          'Visual identity, event posters, editorial artwork and digital graphics for ISAAC programmes.',
        countLabel: 'To be confirmed',
        members: [
          {
            id: 'media-slot-1',
            name: 'Name to be added',
            pendingMeta: 'Role and club to be confirmed',
            isPlaceholder: true,
          },
          {
            id: 'media-slot-2',
            name: 'Name to be added',
            pendingMeta: 'Role and club to be confirmed',
            isPlaceholder: true,
          },
        ],
      },
    ],
  },
  {
    id: 'editorial-and-founders',
    artwork: {
      src: '/images/team/creti-moon.jpg',
      width: 960,
      height: 1399,
      alt: 'Two observers beneath a glowing cratered Moon, one at a telescope and one writing notes',
      artist: 'Donato Creti',
      title: 'Astronomical Observations: The Moon',
      year: '1711',
      sourceCredit: 'Public domain via Wikimedia Commons.',
      descriptionPrefix:
        'From the same 1711 Vatican series advocating for the Bologna Observatory, one observer aims a refracting telescope at the cratered Moon while his companion records the view on paper below. Together they capture the quiet partnership between observation and writing.',
      loading: 'lazy',
    },
    categories: [
      {
        id: 'newsletter-content',
        title: 'Newsletter and Content Writing Team',
        navLabel: 'Newsletter & Content',
        description:
          'Editors and writers preparing Echoes in the Void and community dispatches.',
        publicationsNote: true,
        countLabel: '3 listed · open',
        members: [
          {
            id: 'newsletter-vaibhav-rikhari',
            name: 'Vaibhav Rikhari',
            club: 'Celestials',
            institution: IIST_INSTITUTION,
          },
          {
            id: 'newsletter-sonalika-shaw',
            name: 'Sonalika Shaw',
            club: 'Celestia',
            institution: 'Dr D. Y. Patil School of Science and Technology, Pune',
          },
          {
            id: 'newsletter-sarthak-arora',
            name: 'Sarthak Arora',
            club: 'Astrae',
            institution: 'IISc Bengaluru',
          },
          {
            id: 'newsletter-slot-1',
            name: 'Name to be added',
            pendingMeta: 'Role and club to be confirmed',
            isPlaceholder: true,
          },
          {
            id: 'newsletter-slot-2',
            name: 'Name to be added',
            pendingMeta: 'Role and club to be confirmed',
            isPlaceholder: true,
          },
        ],
      },
      {
        id: 'co-founders',
        title: 'Co-founders',
        navLabel: 'Co-founders',
        description:
          'Founding student organisers who initiated the network between astronomy clubs in India.',
        countLabel: 'To be confirmed',
        members: [
          {
            id: 'cofounder-slot-1',
            name: 'Name to be added',
            pendingMeta: 'Club and institution to be confirmed',
            isPlaceholder: true,
          },
          {
            id: 'cofounder-slot-2',
            name: 'Name to be added',
            pendingMeta: 'Club and institution to be confirmed',
            isPlaceholder: true,
          },
        ],
      },
    ],
  },
  {
    id: 'alumni-archive',
    artwork: {
      src: '/images/team/vermeer-astronomer.jpg',
      width: 960,
      height: 1091,
      alt: 'A seventeenth-century astronomer turning a celestial globe beside an open window',
      artist: 'Johannes Vermeer',
      title: 'The Astronomer',
      year: '1668',
      sourceCredit: 'Public domain via Wikimedia Commons.',
      descriptionPrefix:
        'Painted in Delft in 1668 and now in the Louvre, Vermeer’s scholar turns a celestial globe after Jodocus Hondius beside Adriaan Metius’s astronomical treatise ',
      descriptionCite: 'Institutiones Astronomicae Geographicae',
      descriptionSuffix:
        ' (1621) and an astrolabe. Golden window light holds the quiet moment between study and discovery.',
      loading: 'lazy',
    },
    categories: [
      {
        id: 'alumni',
        title: 'Alumni',
        navLabel: 'Alumni',
        description: 'For future cohorts.',
        countLabel: 'Archive',
        members: [],
        isAlumni: true,
      },
    ],
    showFooterLinks: true,
  },
]

export const TEAM_CATEGORIES: TeamCategory[] = TEAM_BANDS.flatMap((band) => band.categories)
