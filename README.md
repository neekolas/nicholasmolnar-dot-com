# nicholasmolnar.com

A static Zola site. Pages use system fonts, under 1 KB of inline CSS, and no JavaScript. Cloudflare Workers Static Assets serves the files with no Worker script. See `DESIGN.md` for the look and `AGENTS.md` for the working rules.

## Run locally

Install Node 24, then:

```sh
npm ci
npm run setup
npm run dev
```

Open http://127.0.0.1:1111. The dev server shows drafts and reloads on save.

## Write a post

Add a Markdown file in `content/`. The file name becomes the URL, so `my-first-post.md` becomes `/my-first-post/`.

```toml
+++
title = "My first post"
date = 2026-09-27
draft = true
+++
```

Write the post below the metadata. Set `draft = false` to publish it. Published posts appear in the right-hand list, newest first.

Edit `content/_index.md` for the home paragraph, `zola.toml` for the external links, and `templates/style.css` for the design.

## Embed a tweet

Put this on its own line in a post, with a blank line before and after it:

```text
{{ <tweet url="https://x.com/nickmolnar/status/1234567890" /> }}
```

`id="1234567890"` works too. Then fetch the tweet once:

```sh
npm run tweets
```

This finds every tweet that posts use and downloads the missing ones from the X API, which bills about $0.005 per post read. It needs a bearer token from an app in the [X developer console](https://console.x.com): put `X_BEARER_TOKEN=...` in a `.env` file at the repo root (git ignores it). X's free embed endpoint stopped serving servers in December 2026. Each tweet is saved as `data/tweets/<id>.json`. Its photos and video thumbnails are saved in `static/tweets/<id>/`. Commit both. Builds read only these files, so a page makes no request to X and loads no script. A video shows its thumbnail and links to the tweet.

`npm run tweets -- <url or id>` fetches specific tweets and prints the line to paste. Add `--force` to fetch a stored tweet again. `npm run tweets -- --rebuild` rewrites the stored files from the saved API response, without the network, after a change to `scripts/tweets.mjs`. `npm test` fails if a post uses a tweet that is not stored.

If X deletes a tweet, the stored copy still renders. The JSON is plain, so you can also write one by hand. The tweet styles in `templates/tweet.css` are only added to pages that contain a tweet.

## Test and publish

There are no pull requests. Run the full validation, then merge to `main` and push:

```sh
npm test
git push origin main
```

A push to `main` runs `npm test` in GitHub Actions and deploys to Cloudflare. Deployment needs the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets. Without them, the workflow validates and skips the deploy.

To check the production build locally, run `npm run preview` and open http://localhost:8787.

## Custom domain

The Worker is `nicholasmolnar-com` and deploys to its `workers.dev` address. To serve `nicholasmolnar.com`, check the domain's DNS, then add this to `wrangler.jsonc`:

```json
"routes": [{ "pattern": "nicholasmolnar.com", "custom_domain": true }]
```
