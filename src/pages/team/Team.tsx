import FlexCarousel, { type FlexCarouselItem } from '../../components/flex-carousel/FlexCarousel'
import './Team.css'

const TEAM_ITEMS: FlexCarouselItem[] = [
  {
    src: '/images/team/arjun-sharma.jpg',
    alt: 'Dr. Arjun Sharma',
    title: 'Dr. Arjun Sharma',
    subtitle: 'Executive Director & Research Co-Lead'
  },
  {
    src: '/images/team/ananya-sen.jpg',
    alt: 'Ananya Sen',
    title: 'Ananya Sen',
    subtitle: 'Council President & Observational Lead'
  },
  {
    src: '/images/team/rohit-verma.jpg',
    alt: 'Rohit Verma',
    title: 'Rohit Verma',
    subtitle: 'Chief Technology Officer & Instrumentation Lead'
  },
  {
    src: '/images/team/priya-nair.jpg',
    alt: 'Priya Nair',
    title: 'Priya Nair',
    subtitle: 'Director of Dark-Sky Expeditions & Field Operations'
  },
  {
    src: '/images/team/vikram-aditya.jpg',
    alt: 'Vikram Aditya',
    title: 'Vikram Aditya',
    subtitle: 'Computational Astrophysics & Data Science Lead'
  },
  {
    src: '/images/team/tanya-mukherjee.jpg',
    alt: 'Tanya Mukherjee',
    title: 'Tanya Mukherjee',
    subtitle: 'Head of Science Communications & National Outreach'
  },
  {
    src: '/images/team/kavya-patel.jpg',
    alt: 'Kavya Patel',
    title: 'Kavya Patel',
    subtitle: 'Lead Astrophotographer & Photometry Specialist'
  },
  {
    src: '/images/team/sidharth-mehta.jpg',
    alt: 'Sidharth Mehta',
    title: 'Sidharth Mehta',
    subtitle: 'National Collegiate Chapters Liaison'
  }
]

export default function Team() {
  return (
    <div className="team-page">
      <section className="team-carousel-section">
        <FlexCarousel
          items={TEAM_ITEMS}
          preset="liquid"
          intro="rise"
          cardHeight={0.5}
          gap={12}
          squeeze={0.2}
          focusOnClick
          captions
          fit="natural"
          radius={0}
          lensWidth={0.74}
          lensHeight={1.18}
          tilt={62}
          roundness={1}
          bend={0.34}
          reach={0.38}
          curl="twist"
          dispersion={0.45}
          liquid={0}
          followCursor={false}
          autoplay={false}
          interval={4}
          captureWheel
          ditherFocus
          ditherProps={{
            pattern: 'floyd',
            pixelSize: 2,
            inkColor: '#0c0d18',
            paperColor: '#fcfeed',
            revealRadius: 200,
            softness: 0.6,
            linger: 1,
            fit: 'cover',
            rimColor: '#a78bfa',
            palette: 'duotone',
            levels: 2,
            contrast: 1.15,
            brightness: 0,
            rim: 0,
            reverse: false,
            wander: false,
            clickBurst: true
          }}
        />
      </section>
    </div>
  )
}
