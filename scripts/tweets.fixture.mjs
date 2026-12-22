// A made-up tweet in the shape that X's syndication endpoint returns. Used by tests.

// Build entity indices the way X does: in code points of the escaped text.
function at(text, needle) {
  const cps = Array.from(text);
  const n = Array.from(needle);
  for (let i = 0; i <= cps.length - n.length; i++) {
    if (cps.slice(i, i + n.length).join('') === needle) return [i, i + n.length];
  }
  throw new Error(`missing ${needle}`);
}

const quoteText = 'An older thought https://t.co/qmedia';
const quoted = {
  id_str: '111', created_at: '2020-01-02T03:04:05.000Z', text: quoteText,
  display_text_range: [0, Array.from(quoteText).length],
  user: { name: 'Old Me', screen_name: 'oldme' },
  entities: { media: [{ indices: at(quoteText, 'https://t.co/qmedia'), url: 'https://t.co/qmedia' }] },
  mediaDetails: [{ type: 'photo', media_url_https: 'https://pbs.twimg.com/media/QQQ.jpg', sizes: { medium: { w: 1200, h: 800 } }, ext_alt_text: 'A chart' }],
};
const text = '@someone 🎉 Tom &amp; Jerry &lt;3\nsee https://t.co/abc #Zola $BTC https://t.co/media';
export const raw = {
  __typename: 'Tweet', id_str: '222', created_at: '2024-03-05T10:00:00.000Z', text,
  display_text_range: [at(text, '🎉')[0], Array.from(text).length],
  in_reply_to_screen_name: 'someone',
  user: { name: 'Example Person', screen_name: 'example' },
  entities: {
    user_mentions: [{ indices: at(text, '@someone'), screen_name: 'someone' }],
    urls: [{ indices: at(text, 'https://t.co/abc'), display_url: 'example.com/a', expanded_url: 'https://example.com/a' }],
    hashtags: [{ indices: at(text, '#Zola'), text: 'Zola' }],
    symbols: [{ indices: at(text, '$BTC'), text: 'BTC' }],
    media: [{ indices: at(text, 'https://t.co/media'), url: 'https://t.co/media' }],
  },
  mediaDetails: [{ type: 'video', media_url_https: 'https://pbs.twimg.com/ext_tw_video_thumb/1/pu/img/VVV.jpg', sizes: { medium: { w: 1200, h: 675 } } }],
  quoted_tweet: quoted,
};

// The same kind of tweet as X API v2 returns it: a reply with a quote and photos.
const apiText = '@someone Tom &amp; Jerry #Zola https://t.co/link https://t.co/quote https://t.co/pic';
const apiAt = (needle) => { const [start, end] = at(apiText, needle); return { start, end }; };
export const api = {
  data: {
    id: '333', author_id: 'u1', created_at: '2026-12-01T10:00:00.000Z', text: apiText,
    in_reply_to_user_id: 'u2',
    attachments: { media_keys: ['3_1', '7_2'] },
    referenced_tweets: [{ type: 'replied_to', id: '300' }, { type: 'quoted', id: '444' }],
    entities: {
      mentions: [{ ...apiAt('@someone'), username: 'someone', id: 'u2' }],
      hashtags: [{ ...apiAt('#Zola'), tag: 'Zola' }],
      urls: [
        { ...apiAt('https://t.co/link'), url: 'https://t.co/link', display_url: 'example.com/a', expanded_url: 'https://example.com/a' },
        { ...apiAt('https://t.co/quote'), url: 'https://t.co/quote', display_url: 'x.com/old/status/444', expanded_url: 'https://x.com/old/status/444' },
        { ...apiAt('https://t.co/pic'), url: 'https://t.co/pic', display_url: 'pic.x.com/abc', expanded_url: 'https://x.com/example/status/333/photo/1', media_key: '3_1' },
      ],
    },
  },
  includes: {
    users: [{ id: 'u1', name: 'Example Person', username: 'example' }, { id: 'u2', name: 'Someone', username: 'someone' }, { id: 'u3', name: 'Old Me', username: 'oldme' }],
    media: [
      { media_key: '3_1', type: 'photo', url: 'https://pbs.twimg.com/media/AAA.jpg', width: 1200, height: 800, alt_text: 'A cat' },
      { media_key: '7_2', type: 'video', preview_image_url: 'https://pbs.twimg.com/ext_tw_video_thumb/2/pu/img/BBB.jpg', width: 1280, height: 720 },
    ],
    tweets: [{
      id: '444', author_id: 'u3', created_at: '2020-01-02T03:04:05.000Z', text: 'short',
      note_tweet: { text: 'A long post that goes past 280 characters.', entities: {} },
    }],
  },
};
