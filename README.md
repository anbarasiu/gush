# Gush - Writing Inspiration Prompts

**Live site:** [gush.anbuu.in](https://gush.anbuu.in)

Gush gives writers a prompt and a place to write, then turns the piece into an image card to share. Drafts are saved in the browser. There are no accounts and no server.

## Adding prompts

Prompts are in `src/prompts/`, one per line. Word prompts are written as `Word: its meaning`. Lines starting with `#` are ignored.

## Development

Needs Node 22.12 or later.

```bash
npm install
npm start        # http://localhost:4321
npm run build    # type check, then build to dist/
npm test         # browser tests against the built site
```

The tests need a browser the first time: `npx playwright install chromium`.

## Structure

- `src/components/` - React components: the writing screen, card maker and saved pieces
- `src/lib/` - prompts, drafts, text wrapping and card drawing
- `src/pages/` - Astro pages
- `astro.config.mjs` - also generates the service worker that makes the site work offline

## Deployment

```bash
npm run deploy
```

This builds the site and pushes it to the `docs/` folder of the `gh-pages` branch, which GitHub Pages serves.

## Credits

Theme based on Dimension by [HTML5 UP](https://html5up.net). Card photos from [Unsplash](https://unsplash.com/collections/9972615/gush). Icon by [Freepik](https://www.flaticon.com/authors/freepik).
