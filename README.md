# Synthesizer Alien — Official Website

Static, zero-dependency website for **Synthesizer Alien** (`@Synthesizer_Alien`) and the **XenoFader** audio lab. Built for **Cloudflare Pages** (0 €/month) and 100% portable to any static host including **Hostinger `public_html`**.

## Project Structure

- `data/site.json` — Channel links, branding, and musical influences
- `data/albums.json` — YouTube playlists and tracks
- `data/plugins.json` — XenoFader plugins catalog (update with your real plugin names/links)
- `data/lore.json` — Blogger story archive (`synthesizeralien.blogspot.com`)
- `public/` — Styles, interactive JS (Web Audio drone synth + lite YouTube embeds + Theater Mode), and optimized artwork
- `src/template.html` — HTML template pre-rendered with SEO metadata and `VideoObject` JSON-LD
- `scripts/build.mjs` — Builds production-ready `dist/`
- `scripts/sync.mjs` — Pulls new uploads from YouTube playlist RSS feeds and Blogger JSON feed (zero API keys)

## Commands

```bash
npm run build   # Build static site into dist/
npm run sync    # Pull new YouTube videos & Blogger posts into data/
npm run update  # Sync + rebuild dist/
```

## Auto-Sync

`.github/workflows/sync-and-deploy.yml` runs daily at 07:00 UTC to fetch new videos from your YouTube playlists and new posts from Blogger.
