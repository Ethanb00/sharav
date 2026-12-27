# Sharav — Website

Marketing site for Sharav, a Mizrahi Jewish food business selling at farmers markets in the
Washington DC / Maryland area. Built with [Astro](https://astro.build/) on **Wix Managed
Headless**.

## How it fits together

- **Code**: this repo (`Ethanb00/sharav`) — an Astro project, source-controlled here as usual.
- **Content**: edited at [eatsharav.com/edit](https://www.eatsharav.com/edit) and saved in a Wix Data
  collection (`site-content`). Publishing there updates the site right away, with no build or release.
- **Forms**: Wix Forms (catering-quote and newsletter submissions), managed from the
  [Wix dashboard](https://manage.wix.com/).
- **Hosting**: published to Wix via the Wix CLI (`npm run release`).

## Structure

Standard Wix-managed Astro layout, see `wix.config.json`, `astro.config.mjs`, and `src/pages/`
for the actual routes.

| Path | What it is |
| --- | --- |
| `src/components/SitePage.astro` | The whole public page: layout, styling, forms |
| `src/lib/content/schema.ts` | Every editable field. Drives the editor's forms and the server's checks |
| `src/lib/content/store.ts` | Loads and saves content in Wix Data |
| `src/lib/content/defaults.ts` | Starting content, read from `src/data/` |
| `src/lib/editor-auth.ts` | Who can sign in to the editor |
| `src/components/editor/`, `src/pages/edit/`, `src/pages/api/editor/` | The editor itself |

## Editing content

Use the editor: <https://www.eatsharav.com/edit>. It covers the menu, market dates, announcement
banner, photos, and all page copy. On Android, open it in Chrome and choose "Install app" (or "Add to
Home screen") from the Chrome menu.

- **Sign-in** is Microsoft (below) or Wix member login, limited to the verified email addresses in the `EDITOR_EMAILS`
  environment variable (default `ethan@eatsharav.com`, separate several with commas). A session lasts
  60 days. Taking an address off the list ends its session at the next release.
- **Every publish is a new row** in `site-content` holding all of the site's content. The newest row is
  live, and older ones are listed under "Past versions".
- **Photos** go to the Wix Media Manager.
- **Form submissions** are in the Wix dashboard under Contacts / Forms.

**Editing `src/data/` does not change the site once something has been published from the editor.**
Those files (`content/*.md`, `menu/*.ts`) are the starting content, and the fallback if Wix Data can't
be reached. To change content without the editor, add a row to `site-content` that copies the newest
row's `content` with your change made. Don't edit or delete existing rows, they are the history.

### Microsoft sign-in

The "Sign in with Microsoft" button uses an app registration in Sharav's Microsoft 365 directory
([Entra admin center](https://entra.microsoft.com), App registrations, "Sharav Editor"): single tenant,
platform Web, redirect URI `https://www.eatsharav.com/api/editor/microsoft`, "ID tokens" turned on. It has
no client secret, so nothing expires. The button shows once these are set with `wix env set` and released:

- `MICROSOFT_TENANT_ID` and `MICROSOFT_CLIENT_ID`: the directory and application ids.
- `MICROSOFT_EDITORS`: who can edit, as `<user object id>=<email>`, separated by commas. The email also
  has to be in `EDITOR_EMAILS`.

### Making something new editable

1. Add the field to its section in `src/lib/content/schema.ts`, and to the `SiteContent` type there.
2. Give it a starting value in `src/lib/content/defaults.ts`. Versions saved before the field existed
   use this value.
3. Use it in `src/components/SitePage.astro`.

### The `site-content` collection

Admin-only for reading and writing; the server uses elevated calls. Fields: `content` (object) and
`savedBy` (text). The older `market-schedule` collection is only read for the starting content.

## Running locally

```bash
npm install --ignore-scripts   # --ignore-scripts skips sharp's native build (unused here)
npm run dev                    # wix dev — local dev server
EDITOR_LOCAL=1 npm run dev     # same, with /edit open and publishes kept in memory, not on the live site
```

## Deploying

```bash
npm run build     # wix build
npm run release   # wix release — publishes to the live Wix site
```

Only code changes need this. Content published from the editor is live immediately.

