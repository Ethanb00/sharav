# CLAUDE.md

Notes for Claude sessions working in this repo. See `README.md` for how the site fits together
and where content lives.

## Session setup (do this first)

Before building, releasing, or running any `wix` command that talks to the Wix account
(`wix build`, `wix release`, `wix env ...`, `wix preview`), run these in order:

```bash
npm install --ignore-scripts          # --ignore-scripts skips sharp's native build (unused here)
npx wix login --api-key "$WIX_API_KEY"
npx wix whoami                        # expected: ethan@eatsharav.com
```

- `WIX_API_KEY` is provided as an environment secret in the cloud environment. If it is not
  set, stop and ask Ethan to add it to the environment's secrets. Do not try to log in
  interactively.
- If `npx wix whoami` shows any account other than `ethan@eatsharav.com`, stop and tell Ethan
  before building or releasing. Releasing from the wrong account can fail or target the wrong
  site.

## Never print the API key

- Always pass it as `"$WIX_API_KEY"`. Never `echo` it, paste its value into a command, or write
  it to a file, commit, PR, comment, or chat message.
- To check that it exists, test it without showing it: `[ -n "$WIX_API_KEY" ] && echo set`.
- If a command's output ever includes the key, do not repeat that output anywhere.

## Building and releasing

```bash
npm run build     # wix build
npm run release   # wix release, publishes to the live site at eatsharav.com
```

`npm run release` changes the live site, so only run it when Ethan has asked for a release.
Run `npx astro check` after editing anything in `src/data/content/*.md` (see README).
