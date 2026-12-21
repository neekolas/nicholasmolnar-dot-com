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
