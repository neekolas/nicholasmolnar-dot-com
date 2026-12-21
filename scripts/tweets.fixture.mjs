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
