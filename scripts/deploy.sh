#!/usr/bin/env bash
# Publishes the site. Extra arguments go to git commit. GitHub Pages serves gush.anbuu.in from the docs/ folder of the gh-pages branch.
set -euo pipefail
cd "$(dirname "$0")/.."

npm run build
test -s dist/index.html && test -s dist/CNAME && test -e dist/.nojekyll

git fetch origin gh-pages
work=$(mktemp -d)
trap 'git worktree remove --force "$work"' EXIT
git worktree add --detach "$work" FETCH_HEAD

rm -rf "$work/docs"
cp -R dist "$work/docs"
git -C "$work" add -A docs
if git -C "$work" diff --cached --quiet; then
  echo "Nothing new to deploy."
  exit 0
fi
git -C "$work" commit -m "Deploy $(git rev-parse --short HEAD)" "$@"
git -C "$work" push origin HEAD:gh-pages
