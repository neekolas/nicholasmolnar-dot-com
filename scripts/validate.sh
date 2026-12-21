#!/bin/sh
# Full local validation. Run before every merge to main.
set -eu
cd "$(dirname "$0")/.."

fail() { echo "FAIL: $*" >&2; exit 1; }

sh scripts/install-zola.sh >/dev/null
node --test scripts/tweets.test.mjs >/dev/null || fail 'tweet script tests failed (run: node --test scripts/tweets.test.mjs)'
node scripts/tweets.mjs --check
.bin/zola check --skip-external-links
.bin/zola build

# Browser JavaScript budget: 0 bytes.
if grep -rliE '<script|javascript:| on[a-z]+=' public --include='*.html'; then
  fail 'built HTML contains script or inline event handlers'
fi

# No fonts, images, stylesheets, or other third-party requests.
if grep -rlE '(src|href)="?https?://[^"> ]*\.(js|css|woff2?|ttf|otf|png|jpe?g|gif|svg|webp)' public --include='*.html' \
  || grep -rl '<link rel="?stylesheet' public --include='*.html'; then
  fail 'built HTML loads an external asset'
fi

# Size budgets.
css=$(wc -c < templates/style.css)
[ "$css" -le 1024 ] || fail "templates/style.css is $css bytes (budget 1024)"
home=$(wc -c < public/index.html)
[ "$home" -le 3072 ] || fail "public/index.html is $home bytes (budget 3072)"

# Drafts must not be published.
for f in content/*.md; do
  [ "$(basename "$f")" = _index.md ] && continue
  if grep -qE '^draft *= *true' "$f"; then
    slug=$(basename "$f" .md)
    [ ! -e "public/$slug" ] || fail "draft $f was published"
  fi
done

[ -f public/404.html ] || fail 'missing public/404.html'

npx wrangler deploy --dry-run >/dev/null

echo "OK: CSS ${css} B, home ${home} B, 0 B JavaScript"
