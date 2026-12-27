# CLAUDE.md

Notes for Claude sessions working in this repo. See `README.md` for how the site fits together
and where content lives.

## Content changes

Ethan edits content at https://www.eatsharav.com/edit, and the live content is the newest row of the
`site-content` Wix Data collection, not the files in `src/data/`. For a content request, read "Editing
content" in the README first: changing a file in `src/data/` will not change the site.
To work on the editor, run it with `EDITOR_LOCAL=1` so test publishes never reach the live site.

## Session setup (do this first)

Before building, releasing, or running any `wix` command that talks to the Wix account
(`wix build`, `wix release`, `wix env ...`, `wix preview`), run these in order:

```bash
npm install --ignore-scripts          # --ignore-scripts skips sharp's native build (unused here)

# The Wix CLI switches to an "AI agent mode" when it sees Claude's env vars, and in that mode it
# ignores --refresh-token. Ethan approved hiding those vars from Wix CLI commands only.
WIXENV=$(env | cut -d= -f1 | grep -E '^(CLAUDE|AI_AGENT|CCR_PRELOAD)' | sed 's/^/-u /' | tr '\n' ' ')
timeout 90 env $WIXENV npx wix login --refresh-token "$wix_refresh_token" </dev/null
npx wix whoami                        # expected: ethan@eatsharav.com
npx wix env pull                      # writes .env.local (gitignored); the build needs it
```

- `wix_refresh_token` (lowercase) is set in the cloud environment's variables. If it is not
  set, or login fails with an invalid or expired token, stop and ask Ethan. The token expires
  around 2027-11-27 and is renewed with a one-time browser login (`npx wix login` prints a code
  for Ethan to enter at users.wix.com).
- Wix API keys do not work here. Even with all site permissions, `wix env pull` and
  `wix release` fail with `PERMISSION_DENIED VELO.APP_PROJECT_READ`.
- If `npx wix whoami` shows any account other than `ethan@eatsharav.com`, stop and tell Ethan
  before building or releasing.
- Wrap `wix` commands in `timeout` and feed them `</dev/null`, so a login prompt can't hang the
  session.

## Never print the token

- Always pass it as `"$wix_refresh_token"`. Never `echo` it, paste its value into a command, or
  write it to a file, commit, PR, comment, or chat message.
- To check that it exists, test it without showing it: `[ -n "$wix_refresh_token" ] && echo set`.
- If a command's output ever includes the token, do not repeat that output anywhere.

## Building and releasing

```bash
npm run build                                  # wix build
npx wix release -c "<short note>" -t minor     # publishes to the live site at eatsharav.com
```

Releasing changes the live site, so only release when Ethan has asked for it. Afterward, check
https://www.eatsharav.com (the bare domain redirects to www).
Run `npx astro check` before releasing.
