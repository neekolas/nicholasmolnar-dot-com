#!/usr/bin/env node
// Fetch tweets once and store them as JSON for build-time embeds.
//
//   npm run tweets                 Fetch every tweet that posts use and that is not stored yet.
//   npm run tweets -- <id|url>...  Fetch these tweets and print their shortcodes.
//   npm run tweets -- --force ...  Fetch again even if a tweet is stored.
//   npm run tweets -- --rebuild    Rebuild stored files from their saved API response. No network.
//   npm run tweets -- --check      Fail if a post uses a tweet that is not stored. No network.
//
// Each tweet is stored at data/tweets/<id>.json. Its photos and video posters are
// saved in static/tweets/<id>/, so pages make no requests to X.

import { mkdir, readFile, readdir, rm, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.env.TWEETS_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = join(root, 'data/tweets');
const mediaDir = join(root, 'static/tweets');
const contentDir = join(root, 'content');
const SOURCE = 'https://cdn.syndication.twimg.com/tweet-result';
const TAG = /\{\{\s*<tweet\b([^>]*?)\/>\s*\}\}/g;

export function tweetId(value) {
  const s = String(value).trim();
  if (/^\d{1,40}$/.test(s)) return s;
  const m = s.match(/\/status(?:es)?\/(\d{1,40})/);
  if (m) return m[1];
  throw new Error(`Not a tweet id or URL: ${s}`);
}

// Tweet ids used by {{ <tweet id="..." /> }} or {{ <tweet url="..." /> }} in Markdown.
export function idsInMarkdown(md) {
  const ids = [];
  for (const [, args] of md.matchAll(TAG)) {
    const m = args.match(/(?:id|url)\s*=\s*["']([^"']+)["']/);
    if (!m) throw new Error(`<tweet /> needs id="..." or url="...": ${args}`);
    ids.push(tweetId(m[1]));
  }
  return ids;
}

async function markdownFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await markdownFiles(p)));
    else if (e.name.endsWith('.md')) out.push(p);
  }
  return out;
}

async function usedIds() {
  const ids = new Set();
  for (const f of await markdownFiles(contentDir)) {
    for (const id of idsInMarkdown(await readFile(f, 'utf8'))) ids.add(id);
  }
  return [...ids];
}

const exists = (p) => access(p).then(() => true, () => false);

// The token that X's own embed widget sends with each request.
const token = (id) => ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, '');

async function fetchRaw(id) {
  const url = new URL(SOURCE);
  url.searchParams.set('id', id);
  url.searchParams.set('lang', 'en');
  url.searchParams.set('token', token(id));
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (res.status === 404) throw new Error(`Tweet ${id} was not found. It may be deleted or private.`);
  if (res.status === 403) throw new Error(`Tweet ${id}: X refused the request (HTTP 403). X's syndication endpoint now turns away clients other than its own embed widget.`);
  if (!res.ok) throw new Error(`Tweet ${id}: X returned HTTP ${res.status}.`);
  const data = await res.json();
  if (!data || !Object.keys(data).length) throw new Error(`Tweet ${id} was not found.`);
  if (data.__typename === 'TweetTombstone') throw new Error(`Tweet ${id} is unavailable (deleted, private or age-restricted).`);
  return data;
}

const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// Split tweet text into lines of plain and linked runs. X counts entity indices in code points.
export function textLines(t) {
  const chars = Array.from(t.text);
  const [start, end] = t.display_text_range ?? [0, chars.length];
  const e = t.entities ?? {};
  const links = [
    ...(e.urls ?? []).map((u) => ({ i: u.indices, text: u.display_url, href: u.expanded_url })),
    ...(e.user_mentions ?? []).map((u) => ({ i: u.indices, href: `https://x.com/${u.screen_name}` })),
    ...(e.hashtags ?? []).map((h) => ({ i: h.indices, href: `https://x.com/hashtag/${encodeURIComponent(h.text)}` })),
    ...(e.symbols ?? []).map((s) => ({ i: s.indices, href: `https://x.com/search?q=%24${encodeURIComponent(s.text)}` })),
    ...(e.media ?? []).map((m) => ({ i: m.indices, drop: true })),
  ]
    .filter((l) => l.i[0] >= start && l.i[1] <= end)
    .sort((a, b) => a.i[0] - b.i[0]);

  const runs = [];
  let pos = start;
  const plain = (a, b) => a < b && runs.push({ text: decode(chars.slice(a, b).join('')) });
  for (const l of links) {
    if (l.i[0] < pos) continue;
    plain(pos, l.i[0]);
    const label = l.text ?? decode(chars.slice(l.i[0], l.i[1]).join(''));
    if (!l.drop) runs.push(/^https?:\/\//.test(l.href) ? { text: label, href: l.href } : { text: label });
    pos = l.i[1];
  }
  plain(pos, end);

  // Break runs into lines and trim the space left where media links were removed.
  const lines = [[]];
  for (const r of runs) {
    r.text.split('\n').forEach((part, n) => {
      if (n) lines.push([]);
      if (part) lines.at(-1).push(r.href ? { text: part, href: r.href } : { text: part });
    });
  }
  const last = lines.at(-1);
  if (last.length && !last.at(-1).href) last.at(-1).text = last.at(-1).text.trimEnd();
  if (last.length && !last.at(-1).text) last.pop();
  while (lines.length && !lines.at(-1).length) lines.pop();
  while (lines.length && !lines[0].length) lines.shift();
  return lines;
}

const tweetUrl = (t) => `https://x.com/${t.user.screen_name}/status/${t.id_str}`;

function mediaSource(m) {
  const url = new URL(m.media_url_https);
  const ext = url.pathname.split('.').pop();
  url.pathname = url.pathname.replace(`.${ext}`, '');
  url.searchParams.set('format', ext === 'png' ? 'png' : 'jpg');
  url.searchParams.set('name', 'medium');
  return { url: url.toString(), ext: ext === 'png' ? 'png' : 'jpg' };
}

// Normalize one tweet (or quoted tweet) into the stored format. Media paths are local.
export function normalize(t) {
  const media = (t.mediaDetails ?? []).map((m, n) => {
    const { ext } = mediaSource(m);
    const size = m.sizes?.medium ?? { w: m.original_info?.width, h: m.original_info?.height };
    return {
      type: m.type === 'photo' ? 'photo' : 'video',
      src: `/tweets/${t.id_str}/${n + 1}.${ext}`,
      width: size.w,
      height: size.h,
      alt: m.ext_alt_text ?? '',
    };
  });
  return {
    id: t.id_str,
    url: tweetUrl(t),
    created_at: t.created_at,
    author: { name: t.user.name, handle: t.user.screen_name },
    reply_to: t.in_reply_to_screen_name ?? null,
    lines: textLines(t),
    truncated: Boolean(t.note_tweet),
    media,
    quote: t.quoted_tweet ? normalize(t.quoted_tweet) : null,
  };
}

async function saveMedia(t) {
  for (const [n, m] of (t.mediaDetails ?? []).entries()) {
    const { url, ext } = mediaSource(m);
    const file = join(mediaDir, t.id_str, `${n + 1}.${ext}`);
    if (await exists(file)) continue;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Media for tweet ${t.id_str}: HTTP ${res.status}`);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
  }
  if (t.quoted_tweet) await saveMedia(t.quoted_tweet);
}

async function store(id, raw) {
  const tweet = { ...normalize(raw), fetched_at: raw.fetched_at, source: SOURCE, raw };
  await mkdir(dataDir, { recursive: true });
  await writeFile(join(dataDir, `${id}.json`), JSON.stringify(tweet, null, 2) + '\n');
  return tweet;
}

async function fetchOne(id, force) {
  const file = join(dataDir, `${id}.json`);
  if (!force && (await exists(file))) return false;
  const raw = await fetchRaw(id);
  raw.fetched_at = new Date().toISOString();
  if (force) await rm(join(mediaDir, id), { recursive: true, force: true });
  await saveMedia(raw);
  const t = await store(id, raw);
  console.log(`Saved ${id} by @${t.author.handle}`);
  return true;
}

async function stored() {
  if (!(await exists(dataDir))) return [];
  return (await readdir(dataDir)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
}

async function check() {
  const problems = [];
  for (const id of await usedIds()) {
    const file = join(dataDir, `${id}.json`);
    if (!(await exists(file))) { problems.push(`Tweet ${id} is used in a post but not stored. Run: npm run tweets`); continue; }
    const t = JSON.parse(await readFile(file, 'utf8'));
    for (const m of [...t.media, ...(t.quote?.media ?? [])]) {
      if (!(await exists(join(root, 'static', m.src)))) problems.push(`Tweet ${id} is missing ${m.src}. Run: npm run tweets -- --force ${id}`);
    }
  }
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
}

export async function main(args = process.argv.slice(2)) {
  const force = args.includes('--force');
  const rest = args.filter((a) => !a.startsWith('--'));
  if (args.includes('--check')) return check();
  if (args.includes('--rebuild')) {
    for (const id of await stored()) {
      const t = JSON.parse(await readFile(join(dataDir, `${id}.json`), 'utf8'));
      await store(id, t.raw);
    }
    return;
  }
  const ids = rest.length ? rest.map(tweetId) : await usedIds();
  let fetched = 0;
  for (const id of ids) if (await fetchOne(id, force)) fetched++;
  if (rest.length) for (const id of ids) console.log(`{{ <tweet id="${id}" /> }}`);
  else console.log(fetched ? `Fetched ${fetched} tweet(s).` : 'All tweets used in posts are stored.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => { console.error(err.message); process.exit(1); });
}
