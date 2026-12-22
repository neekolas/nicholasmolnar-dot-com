// Tests for scripts/tweets.mjs. Run with: npm test
// They use a made-up tweet and a stubbed network, so they run offline.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = mkdtempSync(join(tmpdir(), 'tweets-'));
process.env.TWEETS_ROOT = dir;
const { tweetId, idsInMarkdown, textLines, normalize, fromApi, main } = await import('./tweets.mjs');

import { raw, api } from './tweets.fixture.mjs';

test('reads ids and URLs', () => {
  assert.equal(tweetId('123'), '123');
  assert.equal(tweetId('https://x.com/a/status/456?s=20'), '456');
  assert.equal(tweetId('https://twitter.com/a/status/789/photo/1'), '789');
  assert.throws(() => tweetId('https://x.com/a'));
  assert.deepEqual(idsInMarkdown('a\n{{ <tweet id="1" /> }}\n{{<tweet url="https://x.com/b/status/2"/>}}'), ['1', '2']);
});

test('turns text and entities into lines of runs', () => {
  assert.deepEqual(textLines(raw), [
    [{ text: '🎉 Tom & Jerry <3' }],
    [
      { text: 'see ' }, { text: 'example.com/a', href: 'https://example.com/a' },
      { text: ' ' }, { text: '#Zola', href: 'https://x.com/hashtag/Zola' },
      { text: ' ' }, { text: '$BTC', href: 'https://x.com/search?q=%24BTC' },
    ],
  ]);
});

test('normalizes media, replies and quotes', () => {
  const t = normalize(raw);
  assert.equal(t.url, 'https://x.com/example/status/222');
  assert.equal(t.reply_to, 'someone');
  assert.deepEqual(t.media, [{ type: 'video', src: '/tweets/222/1.jpg', width: 1200, height: 675, alt: '' }]);
  assert.deepEqual(t.quote.lines, [[{ text: 'An older thought' }]]);
  assert.equal(t.quote.media[0].alt, 'A chart');
});

test('reads X API v2 responses', () => {
  const t = normalize(fromApi(api));
  assert.equal(t.url, 'https://x.com/example/status/333');
  assert.equal(t.author.name, 'Example Person');
  assert.equal(t.reply_to, 'someone');
  assert.deepEqual(t.lines, [[{ text: 'Tom & Jerry ' }, { text: '#Zola', href: 'https://x.com/hashtag/Zola' }, { text: ' ' }, { text: 'example.com/a', href: 'https://example.com/a' }]]);
  assert.deepEqual(t.media, [
    { type: 'photo', src: '/tweets/333/1.jpg', width: 1200, height: 800, alt: 'A cat' },
    { type: 'video', src: '/tweets/333/2.jpg', width: 1280, height: 720, alt: '' },
  ]);
  assert.equal(t.quote.author.handle, 'oldme');
  assert.deepEqual(t.quote.lines, [[{ text: 'A long post that goes past 280 characters.' }]]);
  assert.equal(t.quote.truncated, false);
});

test('fetches once, stores JSON and media, then skips', async () => {
  const calls = [];
  process.env.X_BEARER_TOKEN = 'test';
  globalThis.fetch = async (url, opts) => {
    calls.push(String(url));
    if (new URL(url).host === 'api.x.com') assert.equal(opts.headers.authorization, 'Bearer test');
    const u = new URL(url);
    if (u.host === 'api.x.com') return new Response(JSON.stringify(api), { headers: { 'content-type': 'application/json' } });
    return new Response(new Uint8Array([1, 2, 3]));
  };
  mkdirSync(join(dir, 'content'), { recursive: true });
  writeFileSync(join(dir, 'content/post.md'), '+++\ntitle="x"\n+++\n{{ <tweet url="https://x.com/example/status/333" /> }}\n');
  await main([]);
  const saved = JSON.parse(readFileSync(join(dir, 'data/tweets/333.json'), 'utf8'));
  assert.equal(saved.author.handle, 'example');
  assert.equal(saved.raw.data.id, '333');
  assert.ok(existsSync(join(dir, 'static/tweets/333/1.jpg')));
  assert.ok(existsSync(join(dir, 'static/tweets/333/2.jpg')));
  assert.match(calls[0], /^https:\/\/api\.x\.com\/2\/tweets\/333\?/);
  assert.ok(calls.includes('https://pbs.twimg.com/media/AAA?format=jpg&name=medium'));
  const n = calls.length;
  await main([]);
  assert.equal(calls.length, n, 'a stored tweet is not fetched again');
});

test('check fails offline when a used tweet is missing', () => {
  writeFileSync(join(dir, 'content/other.md'), '{{ <tweet id="999" /> }}\n');
  const run = () => execFileSync('node', [join(site, 'scripts/tweets.mjs'), '--check'], { env: { ...process.env, TWEETS_ROOT: dir }, stdio: 'pipe' });
  assert.throws(run, /999 is used in a post but not stored/);
});

test('links only http and https URLs', () => {
  const text = 'go https://t.co/x';
  const lines = textLines({ text, display_text_range: [0, 17], entities: { urls: [{ indices: [3, 17], display_url: 'x', expanded_url: 'javascript:alert(1)' }] } });
  assert.deepEqual(lines, [[{ text: 'go ' }, { text: 'x' }]]);
});
