# ISAAC design guide

Use the current homepage, Mission Log, Events and Sign in as visual references. The owner likes editorial astronomy sites, real club photography and human-made astronomical art. Preserve the character of the individual sections. The owner's latest annotated screenshot takes precedence over these defaults.

## Visual direction

| Element | Current treatment |
| --- | --- |
| Background | Near-black ink `#0b0e0f` on editorial pages, `#0c0d11` on Home. Let the photographs provide most of the colour. Fade cropped, five-tone astronomy plates into negative space at under 50% opacity. Use the ink WebPs in public/landing and keep the artwork credits dialog beside Terms in sync. Keep the Clubs map and Events archive clear of plates. Place the atlas behind the Clubs invitation and the Copernican system at roughly 17% behind the newsletter. |
| Type and rules | Ivory `#fffaf2` or `#fff8e9`, soft grey captions and thin separators. Limit page accents to gold `#f6d7a2` (Home, Voyager), pastel blue `#abc9ec` (Events, Gallery, Sign in) and muted teal `#a5d1ca` (Clubs, Publications). Use `--page-accent` from `src/App.css`. |
| Display | Local Zen Dots for the navigation and major titles. Give long headings room to wrap. Use sentence case for ordinary headings and actions. |
| Reading | Montserrat for editorial paragraphs and forms, D-Din for home copy and compact metadata. Use Allura sparingly for a short handwritten accent such as “A shared sky”. |
| Composition | One dominant image or idea per section. Use generous margins, readable line lengths, aligned columns and deliberate white space. Existing content widths are roughly 87–90%, capped around 1310–1360px. |
| Interaction | Quiet fades, visible keyboard focus and clear hover/active states. Respect reduced motion. Content must be readable on first load without scrolling. |

Reuse the nearest page's variables, font declarations and class conventions. CSS loads globally. Scope new selectors to the page or component. Avoid repeated card grids, decorative counters, glowing borders, floating pills, ornamental icons and competing background effects. Every label should help someone understand the content or take an action.

## Decisions to preserve

- **Navigation** — Full-width translucent header inspired by [Google DeepMind](https://deepmind.google/). Blur and darkness fade gradually below the links. Keep the compact ISAAC lockup at left, links beside it and the outlined sign-in action at right. The header hides on downward scrolling, returns on upward scrolling, and stays available during menu use and keyboard focus. The mobile menu starts at 1000px and below. The owner rejected the old floating capsule.
- **Opening and Home** — The opening uses Frederic Edwin Church’s *Aurora Borealis*. The home hero pairs “Every civilization looks up.” with the owner-selected `DSC_0119 copy.jpg` in its web versions. Keep faces, telescope and sky legible at both portrait and landscape crops. “A shared sky” leads into Astronomy Picture of the Week (APOW), Past events, the quote and “Why join ISAAC?”. At 1000px and below, keep each event photo inside its expanded row.
- **Quote** — Keep the small black-and-white Carl Sagan portrait left aligned, fading into the background, with the quotation beside it and breathing room above and below. Retain the credit “Sharon Begley, writing about Carl Sagan”. [Attribution research](https://carlsaganinstitute.cornell.edu/news/misattribution-will-often-carry-us-quotes-never-were)
- **About** — “ISAAC Mission Log” uses the Voyager Golden Record, an asymmetric opening, a brief history and observations from different clubs. Pair illustrations with real observations. The voice is that of students telling their story.
- **Publications** — Link directly from the main navigation. Keep Newsletter and Blogs as separate sections. Use Allura for *Echoes in the Void* and place the edition below the introduction. Preserve the original April 2026 newsletter timeline artwork on About below First entries.
- **Events** — Show upcoming and recent events ahead of a date-first, year-grouped archive inspired by [IAU past meetings](https://www.iau.org/IAU/Science/Scientific-Meetings/Past-Meetings.aspx). Expand rows to reveal stories, photographs, archived posters and original links. Keep past registration material clearly historical.
- **Gallery** — Keep the moving photo wall. Use local thumbnails, show the complete photograph in the viewer and keep the ISAAC Astrophotography Forum link accessible below the wall and in APOW.
- **Sign in** — Friedrich’s *Moonrise over the Sea* fades into a restrained dot texture. Personal and Club controls stay aligned when switching. Keep labels, autofill, password visibility, recovery and verification accessible.

## Choosing material

1. Prefer authentic ISAAC photographs for club activity. Look in `../assets/google drive data/` and `../assets/isaac past events from insta/`. Match the correct event, participants and date. The Instagram `manifest.json` gives publication dates and original post links. Use the announcement or observing record for an event date.
2. For other imagery, check `../assets/space-photography/`, `astronomical-art/`, `india-isro-astronomy/`, `illustrations/`, `transparent-pngs/` and `icons/` under that library. Choose artwork with a connection to the story. Give photographs equal room. Reuse existing web files where possible.
3. The owner's `../Astrophotography Master folder for website/` has lower priority. Beyond the approved hero, reserve personal work for temporary Gallery or APOW use unless requested.
4. Check `../assets/ATTRIBUTION.md` and `../assets/attribution.json` for the specific work, creator, licence, source and required credit. Check club and social materials separately. Keep originals intact. Export only selected, appropriately sized images, with useful alt text and captions. Keep registration responses, contact sheets, personal details and private meeting links out of public assets.
5. Use accurate Indian English. Prefer a specific club, campus, speaker, date or observation to a grand claim. Verify names, numbers, links and credits. Flag uncertain details for the owner.

## Visual checks

- Compare a desktop around 1440px, the owner's frequent **773 × 747** view, and a **390 × 844** phone. Include 320px for tight layouts and 1000/1001px when navigation changes.
- Check fresh visits with cookie consent visible and returning visits. Check short screens, long headings, image crops, readable contrast, horizontal overflow, menu alignment and stable icons through resizing.
- Try the real interaction, keyboard focus, Escape where applicable, scroll in both directions and reduced motion. For route changes, also test direct links, refresh and Back. Review the result with the owner before redesigning another section.
