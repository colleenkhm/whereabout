# Changelog

All notable changes to whereabout (renamed from "Around the Word" — see the
0.4.0 entry below; briefly renamed to Forin 2026-08-31, then back — see the
dated entries below) are logged here, one entry per version
bump in [pubspec.yaml](pubspec.yaml). Loosely follows
[Keep a Changelog](https://keepachangelog.com/) and
[Semantic Versioning](https://semver.org/) — while the app is pre-1.0
(`0.x.y`), minor bumps mean "new feature," patch bumps mean "fix," and none
of it implies API/data stability the way it would post-1.0. See `CLAUDE.md`
for what a version bump should actually mean day to day.

This is a **user-facing-change log**, not a commit log — git history already
has the commit-by-commit detail; this file is for "what changed and why
would a tester/traveler notice," one entry per release. Skip pure internal
refactors/doc updates unless they're worth calling out.

## [Unreleased]

### Added
- The site's version number now shows at the bottom of the Sources &
  credits page, next to Built by.
- Sign in or create an account with a code sent by email, from a new Sign in
  link in the header. Staging only (behind the `accounts` flag); not
  visible on prod yet.
- Mark a country as Visited and/or Interested from the top of its page,
  and see your marked countries on the Account page. Staging only
  (behind the `accounts` flag); not visible on prod yet.
- Set up your profile after creating an account: your name, who can see
  your profile, a profile photo, and the countries you've visited or want
  to visit. Everything but the name can be skipped, and Edit profile on
  the Account page brings the steps back. Staging only (behind the
  `accounts` flag); not visible on prod yet.
- Your traveler profile on the Account page: name, home base, photo on a
  stamp, trip and companion counts, and a postcard for every trip, grouped
  by year. Add or edit trips (countries, dates, a name and a photo) with
  "New trip", and filter postcards by tapping a country's stamp. Pick
  one of eight profile colors in setup. Share your link to add travel
  companions: they send a request, you accept. Companions can see each
  other's trips; "Anyone with my link" opens your profile to everyone you
  send it to. Staging only (behind the `accounts` flag); not visible on
  prod yet.
- A page for every trip: tap a postcard to open it. Each trip is marked
  past, current or future. Future and current trips show a countdown, the
  itinerary with arrival dates per country, each country's travel advisory,
  visa and entry summary, exchange rate and converter, the national public
  holidays during your stay, and a private pre-trip checklist. Past trips
  show the itinerary, a photo gallery, your notes from the trip, and a
  placeholder for the places you went. Trips are edited from their page
  now, and anyone who can see your profile can see your trip pages, photos
  and notes (the checklist stays yours only). Staging only (behind the
  `accounts` flag); not visible on prod yet.
- "Holidays" section on the country page — public holidays, sourced from
  Nager.Date. Data is imported; the section isn't in the app yet.

### Changed
- Marking a country Visited now asks if you want to add a trip there,
  unless one of your trips already includes it. Add trip opens the trip
  form with the country already picked; once saved, View trip links to
  it. Also fixed: tapping Visited or Interested right as the page loads
  no longer gets undone. Staging only (behind the `accounts` flag).

- Your countries on the Account page: visited countries are filled green
  and wanted-to-visit ones have a dashed outline, on a tinted background,
  so the two lists are easy to tell apart. Staging only (behind the
  `accounts` flag).

- Country page header: on desktop, the flag stamp sits next to the country
  name and the Visited/Interested buttons move to the right. On phones, the
  local time and currency line is bigger. Convert is now a clearly clickable
  button with a calculator icon.

- On desktop, the home page's Get involved, Sign in and Sources & credits
  buttons (and the US BETA label) are bigger, so they stand out from the
  moving flags.

### Fixed
- On phones, the header's Get involved and Sign in links no longer run off
  the edge of the screen. They move to their own line when there isn't room.

### Security
- Sending a sign-in code now runs a quick bot check (Cloudflare
  Turnstile). Most people won't see it; if it needs a click, a small box
  appears under the form. Staging only (behind the `accounts` flag).
- Every page now carries a Content Security Policy, so the browser only
  runs the site's own scripts and only talks to the services it uses.

## [0.15.1] — 2026-12-08

### Changed
- The BETA label now reads US BETA, and the About page explains that
  whereabout is built for US users for now, and how to get involved in
  taking it further.

## [0.15.0] — 2026-12-01

### Added
- A currency converter on every country page: tap CONVERT on the time and
  currency bar, type an amount in US dollars or the local currency, and the
  other side fills in. Uses the live rate loaded with the page, so you no
  longer leave the site to convert.

## [0.14.1] — 2026-11-25

### Added
- Anonymous visit counts (Umami), so we can see which countries and cards
  get used. No cookies, nothing tied to who you are, and form text and
  emails are never sent.

## [0.14.0] — 2026-11-23

### Added
- Two new links under Resources: Radio Garden (live radio from around the
  world) and OpenGuessr (a place-guessing game).

### Changed
- Languages always opens now. A country with no language census data, or
  no speaker percentages, says so and links to the add/dispute form.
- When to Visit shows at most four months, picked so each reason for
  visiting gets at least one. Month squares no longer repeat their month
  names or open with "Best months to visit —".
- The Languages card has a new talking-head icon and sits right after Map.
- Cities: the source link sits on the left under the list, clear of the
  population numbers, with no extra rule below the last city.
- "Get involved" and "Sources & credits" lift on hover, like the country
  cards, so they read as links.
- The BETA label and the Get involved / Sources & credits tags are now one
  size everywhere, with BETA in bold. On dark country headers, Get
  involved's shadow turns white so it stays visible.
- Pushpins on the country board take the page's text color, so they
  never blend into the page, and white cards keep an ink shadow on dark
  pages.
- The departures bar shows the currency name in capitals, matching the
  rest of the line.
- The Get involved button is hidden on the Get involved page itself.

## [0.13.0] — 2026-11-23

### Added
- whereabout is now in beta: a "BETA" label sits beside the logo on every
  page, and Sources & credits notes that information is still being
  collected, with a link to Get involved.
- Get involved: a "Get involved" button (top right) opens a new page where you
  can pick a country and add to or dispute its information. Each card is
  marked ADD or DISPUTE, and tapping it opens a short form: your
  information, optional tips & things to know (on ADD cards; Cities also
  asks why it's recommended), an optional source, your email, and an
  opt-in to attach it to your account once accounts launch. A "Something
  Else?" card takes anything that doesn't fit the others. DISPUTE forms
  open with the current information above them. ADD and DISPUTE pop-ups
  get a green or red header to match their stamp.
- General feedback: a "Send general feedback" link under the add/dispute
  card opens a short form for anything about whereabout as a whole, not one
  country.
- Get updates: a sign-up card on the Get involved page takes your email if
  you'd like occasional updates about whereabout, and every contribution
  and feedback form has an opt-in checkbox for the same.
- A slim black airport-style bar under each country's name shows the local
  date, time and exchange rate, with a Convert link. On desktop it also
  shows the UTC offset and the currency's name. On phones, tapping it opens
  the full date, time zone, how far ahead or behind you it is, and the rate
  both ways with common amounts.

### Changed
- Country pages look like a bulletin board. The page is the flag's main
  color, the header under the logo row is the flag's next color, and each
  section is its own pinned object in the flag's other colors: a ticket
  for Visa & Entry, a postcard with a skyline for Cities, a folded map, a
  globe for Border Countries, a speech bubble for Languages, a clipboard
  for Travel Advisory, a sticky note for Practical Norms, a tear-off
  calendar for When to Visit and a notebook page for Resources. Country
  pages use small flag colors too, like China's yellow stars.
- The whereabout logo row, the country name + stamp and the date/time bar
  stay pinned to the top of the screen as a country page scrolls.
- A card's pop-up header matches its accent color.
- Every page except home ends in a black footer with a Sources & credits
  link. On the home screen, the GET INVOLVED and SOURCES & CREDITS tags are
  white with a black shadow.
- The flags behind the home screen search now drift in rows, alternating
  direction.
- The Sources & credits page puts its beta note on a black sticker beside
  the title.

## [0.12.0] — 2026-11-23

### Added
- The flag beside the country name is now a classic postage stamp, with the
  country's name in its own language (Ελλάδα, 日本, भारत…) and its country
  code printed underneath.
- Local time is a minimal digital clock (12-hour, with AM/PM) with a
  blinking colon, and the exchange rate sits on a small framed banknote.

### Changed
- Country pages drop the black site header: the logo sits in a row of the
  country's deeper shade above the masthead, behind a perforated line. The
  masthead spreads across the full width on desktop, with a larger country
  name.
- Section cards are pinned tickets: straight-on flat pins, smaller notches
  at the tear line, and white outlines on dark tickets. Long titles like
  "Languages" now fit on phones and no longer clip at the bottom.
- Sections are reordered so the ones most countries have come first;
  Practical Norms and When to Visit move toward the end.
- The Sources & credits page is restyled to match the rest of the site,
  with the builder credit at the bottom. On country pages its link button
  takes the country's color.

## [0.11.0] — 2026-11-21

### Added
- Map card on country pages: an OpenStreetMap map of the country with
  its cities marked. OpenStreetMap and GeoNames are credited on the card
  and on the About screen.

### Changed
- Country pages are now a grid of flag-colored postage cards instead of
  an accordion. Each card opens its details in a bottom sheet on phones
  and a pop-up postcard on desktop. Local time and currency moved into
  the country header.
- New home screen: an ocean-blue page covered in flag stamps, with the
  country search in the middle.
- The site header now shows whereabout's "?" mark in place of the
  globe, and is the same dark bar on every page, so it no longer blends
  into the flag-colored country header.

## [0.10.0] — 2026-11-21

### Changed
- What was initially meant to be a mobile app has been rebuilt as a regular
  website. Pages load faster, text can be selected and searched, every
  country has its own link (e.g. `/country/gr`), and country pages can show
  up in search engines. Page colors appear right away instead of after the
  flag loads.

## [0.9.0] — 2026-11-18

### Added
- Cities and Border Countries show their data source. Every section's
  source line now looks the same.

### Changed
- Every country now lists its languages. Percentage bars appear only where
  the figure has been checked against its original source.
- The Languages card now shows a country's three most-spoken languages, or
  every language spoken by 30% or more if there are more than three.
  English is always listed. South Africa, India, China, Russia and
  Switzerland show five, since they have many large language groups.
- Speaker percentages from censuses and national surveys for many more
  countries, including Australia, New Zealand, the UK, the US, India,
  Sri Lanka, Hong Kong, Mexico, Switzerland, Kyrgyzstan, Turkmenistan,
  Armenia, Georgia, Azerbaijan, Mozambique, Belize, Réunion, Mayotte,
  Guadeloupe, Martinique and French Guiana, plus English for Gibraltar,
  Puerto Rico, Guam, the Northern Mariana Islands, American Samoa, the US
  Virgin Islands, Christmas Island, the Cocos (Keeling) Islands and Norfolk
  Island.
- New language rows where a language is widely spoken: African countries'
  main local languages (e.g. Wolof in Senegal, Mooré in Burkina Faso,
  Mali's 13 national languages), German, Cantonese and Putonghua, Russian
  in Armenia and Georgia, Bengali, Marathi and Telugu in India, Antillean
  Creole, and more.
- Official labels now match current constitutions and laws. French is a
  working language, not an official one, in Mali, Burkina Faso and Niger.
  Russian is no longer marked official in Turkmenistan or Azerbaijan, Swiss
  German isn't official in Switzerland, Arabic isn't official in Israel
  (special status under the 2018 Nation-State law), Tamil isn't official in
  India, and Guaraní isn't official in Argentina (only in Corrientes).

### Removed
- "When to Visit" now shows only hand-written best times (Brazil, Canada,
  Germany, Greece, Ireland). Other countries show "Coming soon" until theirs
  are written.
- "Word of the day" card in the Language section, for now. It will return
  later.

## [0.8.0] — 2026-11-09

### Added
- Countries with no land borders now show "Island" or "Archipelago"
  (or "Island continent" for Australia, "Continent" for Antarctica) with
  a small drawing, instead of "Coming soon."

### Changed
- Country pages load faster.

## [0.7.0] — 2026-10-27

### Added
- About page now lists where the app's data comes from, with each
  source's license and credit.
- Each country's Languages section links to the survey or census behind
  its speaker percentages.
- The country facts data (capitals, currencies, calling codes, borders,
  population, time zones) can be downloaded as a CSV from the About page,
  under the Open Database License.

## [0.5.1] — 2026-10-26

### Changed
- Travel advisories and US entry requirements refresh from the State
  Department when a country page is opened and its data is over 30 days
  old, so "last verified" dates stay current.

## [0.5.0] — 2026-10-25

First web preview, published at www.whereabout.world.

### Added
- Language section shows roughly what share of the population speaks each
  language, including common unofficial languages (Costa Rica only so far).

### Changed
- Country page colors now follow the country's flag.
- Cities section shows a shorter list.
- Home screen: header is just the wordmark (no About link or tagline);
  footer reads "built by Colleen Murray."
- Name is still "whereabout." A rename to "Forin" was made on 2026-08-31
  and reverted on 2026-10-25, before release; expect the name to change
  again.

### Fixed
- Country pages showing no data at all (a database update hadn't been
  applied).

## [0.4.0] — 2026-08-21

### Changed
- **App renamed from "Around the Word" to "whereabout."** App title, iOS/
  Android bundle identifiers, and web app name all updated; no functional
  change. The header wordmark ("Where" + "about" next to the globe icon,
  added in 0.3.0) already anticipated this.

## [0.3.0] — 2026-08-18

### Changed
- **Every searchable country now opens a real country page — no more
  dead-end "coming soon" screen.** A country with no curated content yet
  shows the same page as any other, with each section (Visa & Entry,
  Cities, When to Visit, Travel Advisory, Language, Practical Norms)
  reading "Coming soon" once expanded, instead of a separate page with a
  short message and generic links.
- The rest of the app — category checkboxes, "Personalizing your
  dictionary," Learn/Use, vocab lists, flashcards, and the About page —
  now matches the country page's fonts and colors. Previously only the
  country page and search screen had been restyled.
- Search screen: fixed a leftover cream-colored search field and an
  off-palette blue focus ring, tightened the gap between the search field
  and results, added breathing room around the header text, and turned
  off the debug-mode ribbon.
- A "Whereabout" wordmark now appears next to the globe icon in the header
  on every screen, not just search.

## [0.2.0] — 2026-08-18

### Changed
- Country page (Costa Rica preview) redesigned as a **collapsible-sections
  accordion** — Visa & Entry, Cities, When to Visit, Travel Advisory,
  Language, and Practical Norms each expand/collapse independently, with an
  "Expand all / Collapse all" shortcut on the ticket header. Previously
  everything rendered as one long, always-expanded stack.
- A section with no curated content yet now expands to say "Coming soon"
  instead of being left off the page — every section always shows, so it's
  clear what's still being filled in versus what's simply collapsed.
- New color palette and typeface for the country page specifically (ink,
  lavender, sage, rose, butter, and sky tones; Fraunces/DM Sans/DM Mono),
  replacing the navy-and-gold "boarding pass" look from the previous
  release. Search and the About page are unchanged for now.
- Visa & Entry and Travel Advisory are separate sections again, each citing
  its own source, rather than one combined card.

## [0.1.0] — 2026-08-17

### Added
- Versioning convention established: `0.x.y` through pre-V1 development,
  `1.0.0` reserved for the first real release to actual travelers (see
  `CLAUDE.md`'s Current Plan). Previously the untouched `flutter create`
  default (`1.0.0+1`).
