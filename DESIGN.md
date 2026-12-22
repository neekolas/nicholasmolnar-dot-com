# Design

The site should feel like a personal home page from 1997 that still works well in a current browser: plain HTML, readable text, blue links, and nothing that moves. It is a page of words. Restraint is the design.

## Feel

- Quiet, direct, and personal. One person writing, not a brand.
- Fast because it is small, not because of tricks. Every page should load in one request.
- Content first. If an element doesn't help someone read or find a post, leave it out.

## Visual rules

These match `templates/style.css`. Change the stylesheet and this file together.

| Element | Value |
| --- | --- |
| Background | `#fff` |
| Text | `#111` |
| Links | `#00e`, visited `#551a8b`, underlined (browser defaults) |
| Rules and borders | `1px solid #999` |
| Font | System sans serif: `system-ui, -apple-system, "Segoe UI", sans-serif` |
| Body | 16px, line height 1.55 |
| Page title (h1) | 24px |
| Subheads (h2) | 14px |
| Dates, footer links | 12px |
| Page width | 760px max, 24px side padding, 40px top margin |

## Layout

- Wide screens: the main text on the left and a 200px post list on the right, separated by a thin vertical rule.
- Below 580px: the post list drops below the text, separated by a thin horizontal rule.
- Long URLs and code blocks wrap or scroll inside their column. They never widen the page.
- The home page shows the intro paragraph, then a single line of external links: GitHub, X, LinkedIn, Email.
- A post shows a small home link, the title, the date, then the body.
- An embedded tweet sits in a thin square box (`1px solid #999`, 12px by 16px padding): the author, handle and linked date in 12px at the top, then the text with its links and its photos from this site. A quoted tweet nests inside it in its own box. No avatars, counts, buttons or X branding. Its few rules live in `templates/tweet.css` and load only on pages with a tweet.

## Keep it this way

- No browser JavaScript, web fonts, icon sets, analytics, CSS frameworks, or third-party requests.
- No images in the layout. A post may include an image when the writing needs it.
- No color beyond the values above, and no shadows, gradients, rounded corners, or animation.
- Keep the CSS under 1 KB, inlined in `templates/base.html`. Keep the home page under 3 KB.
- Keep accessibility intact: language attribute, viewport, page titles, real headings, visible keyboard focus, and the browser's default link contrast.

## Writing

- Plain, first-person sentences. Short paragraphs.
- No marketing language, taglines, or calls to action.
- Post titles are sentence case.
