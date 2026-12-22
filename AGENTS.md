# nicholasmolnar.com

Personal site for Nick Molnar. Zola static site, served by Cloudflare Workers Static Assets with no Worker script.

## Workflow

- Don't open pull requests. This is a one-person site and `main` is the release branch.
- When a change is ready, run `npm test`. If it passes, merge to `main` and push. A push to `main` reruns `npm test` in GitHub Actions and deploys.
- If `npm test` fails, fix the cause. Don't loosen a check to get it passing unless Nick asked for that change.

## Commands

- First run: `npm ci && npm run setup`. Setup installs the pinned Zola release into `.bin/` and verifies its checksum (Apple Silicon macOS and x86-64 Linux only).
- `npm run dev`: local server at http://127.0.0.1:1111 with drafts and live reload.
- `npm test`: the full validation in `scripts/validate.sh`. It runs `zola check`, builds `public/`, and fails on any browser JavaScript, external asset, CSS over 1 KB, home page over 3 KB, published draft, or failed `wrangler deploy --dry-run`.
- `npm run tweets`: fetch tweets that posts embed with `{{ <tweet url="..." /> }}` into `data/tweets/<id>.json` and `static/tweets/<id>/`. Uses the paid X API v2 with `X_BEARER_TOKEN` from `.env`; builds never fetch. Commit the results.
- `npm run preview`: the production build through Wrangler at http://localhost:8787.

## Rules

- Read `DESIGN.md` before changing templates, `templates/style.css`, or any visible copy.
- `content/_index.md` holds Nick's exact home paragraph. Change its wording only when he asks.
- `content/example.md` stays a draft. `npm test` relies on it to prove drafts are excluded.
- Change the Zola version only in `scripts/install-zola.sh`, together with both checksums.
- Stored tweets in `data/tweets/` and `static/tweets/` are source. Don't delete them; X may have removed the originals.
- `public/`, `.dev/`, and `.bin/` are generated. Don't edit or commit them.
