# Sharav — Website

Marketing site for Sharav, a Mizrahi Jewish food business selling at farmers markets in the
Washington DC / Maryland area. Built with [Astro](https://astro.build/) on **Wix Managed
Headless**.

## How it fits together

- **Code**: this repo (`Ethanb00/sharav`) — an Astro project, source-controlled here as usual.
- **Backend**: Wix Forms (catering-quote and newsletter submissions) and a small Wix Data
  collection (Market Schedule), managed from the [Wix dashboard](https://manage.wix.com/), no
  custom admin panel or OAuth proxy needed. The menu itself (dishes and prices) lives in this repo,
  see [Updating the menu](#updating-the-menu).
- **Hosting**: published to Wix via the Wix CLI (`npm run release`).

## Structure

Standard Wix-managed Astro layout — see `wix.config.json`, `astro.config.mjs`, and `src/pages/`
for the actual routes. Form submissions and descriptive schedule rows live in Wix (Forms / Data);
the menu, most page copy, and this season's specific market dates are source-controlled in
`src/data/menu/*.ts` and `src/data/content/*.md`.
See [Editing content](#editing-content) for where each kind of change belongs.

## Editing content

The most commonly touched pieces of content live in specific, predictable places:

- **The menu** (dish names, prices, sizes, descriptions, photos, order, "hot"/"signature"
  tags): `src/data/menu/*.ts`, one file per dish. See [Updating the menu](#updating-the-menu).
- **Hero photo** (the large image on the homepage banner): the `HERO_IMAGE_ID` constant near
  the top of `src/pages/index.astro` — a standalone Wix Media asset id, independent of any
  dish's photo.
- **Market Schedule**: two separate systems that both render on the "Find Us" section — see
  [Market Schedule](#market-schedule) below.
- **Form submissions** (catering requests, newsletter signups): Wix dashboard → Contacts / Forms.
- **Most page copy** (headings, intros, eyebrows, FAQ, footer links, the "Our Story" and "Meet
  the Chef" sections): `src/data/content/*.md` — see [Editing copy](#editing-copy-content-collections)
  below. Layout, styling, and anything not sourced from those files (menus, cart logic, the hero
  image id) is still in `src/pages/index.astro`.

### Updating the menu

Each dish is one small file in `src/data/menu/` (`hummus.ts`, `zhug.ts`, etc.), and that file is
the only place the site reads it from. Nothing in Wix Stores needs to match.

```ts
const hummus: MenuItem = {
	name: 'Hummus',
	sku: 'hummus',          // short id, only used for styling
	order: 1,               // position on the menu, lowest first
	price: 10,              // dollars
	size: '8 oz',           // shown as "$10 · 8 oz"; leave out for just "$10"
	description: '...',
	eyebrow: 'Our signature dish', // optional small label
	image: 'wix:image://...',      // optional, see below
	// dark: 'espresso',    // optional: show as a compact dark card instead of a photo card
	// hidden: true,        // optional: take it off the menu for now
};
```

- **Change a price, size, or description**: edit that dish's file.
- **Take a dish off for a while**: add `hidden: true` to its file.
- **Add a dish**: copy an existing file, edit it, then import it and add it to the list in
  `src/data/menu/index.ts`.
- **Photos**: `image` is either a Wix Media asset id (open the photo in the Wix Media Manager →
  "Copy Media ID" → paste the `wix:image://...` string) or a path under `public/images/` (e.g.
  `/images/dishes/hummus.jpg`). Leave it empty to show the "Photo coming soon" placeholder.

### Editing copy (content collections)

Most section copy — eyebrows, headings, intros, button labels — is not hardcoded in
`index.astro`. It's pulled from `src/data/content/*.md` via Astro content collections
(`src/content.config.ts`, the `docs` collection). Each file's name is its id
(`our-story.md` → `getEntry('docs', 'our-story')`); the frontmatter fields are read directly
(`story.heading`), and the markdown body — if the page renders one — becomes the section's
prose. There's no schema, so a field can be added to a `.md` file and referenced in
`index.astro` (or the reverse) freely, but that also means a **typo in a frontmatter key fails
silently** (renders as blank, not an error) — run `npx astro check` after editing a content file
to catch broken YAML before it ships (this has already caught real mistakes, e.g. mismatched
quotes around a pull-quote).

Two files worth knowing about specifically:

- **`src/data/content/our-story.md`** — the Mizrahi history section ("Our Story" / "Why we cook
  this food"). The markdown body is the main prose; `why_label`/`why_text` are the small callout
  box at the end. `story.caption` and `story.byline` are also used by the chef section below.
- **`src/data/content/chef.md`** — the "Meet the Chef" bio. `pull_quote` +
  `quote_attribution` render as the large full-bleed quote break; `epilogue` is the italic
  closing line. `family_caption` labels the family photo (see below).

Both sections float a photo at the top of their body copy so the text wraps around it (the
`<figure class="float-figure float-left|float-right">` markup in `index.astro`, just before
`<StoryContent />` / `<ChefContent />`). The chef section's family photo is optional: it only
renders if `public/images/photo-family.jpg` exists on disk (checked at build time via
`fs.existsSync` in `index.astro`'s frontmatter) — delete the file and the layout collapses back
to a single column automatically, no code change needed.

### Market Schedule

The "Find Us" schedule section is built from **two independent sources** that both render,
stacked:

1. **Specific market dates** (e.g. "every other Sunday through the season") — `market_dates` in
   `src/data/content/find.md`, a plain YAML list of dates (`"September 6, 2026"`, etc.), plus
   `schedule_time` for the shared line above them (`"Sundays, 9AM–1PM"`). This is what to edit
   each season when the calendar changes — it's source-controlled, not in Wix.
2. **Descriptive rows** (venue name, pickup logistics, hours) — the live Wix Data collection
   (dashboard → Content Manager → Market Schedule). This is for the kind of row that doesn't
   change every season.

If `market_dates` is empty, `find.schedule_empty` is shown instead as a plain fallback message.

## Running locally

```bash
npm install --ignore-scripts   # --ignore-scripts skips sharp's native build (unused here)
npm run dev                    # wix dev — local dev server
```

## Deploying

```bash
npm run build     # wix build
npm run release   # wix release — publishes to the live Wix site
```

