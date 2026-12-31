import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA = path.join(ROOT, 'data');
const PUBLIC = path.join(ROOT, 'public');
const DIST = path.join(ROOT, 'dist');
const SITE_URL = process.env.SITE_URL || 'https://synthesizeralien.pages.dev';

const readJson = (name) => JSON.parse(fs.readFileSync(path.join(DATA, name), 'utf8'));
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const parseDurationSeconds = (dur = '') => {
  const parts = String(dur).split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
};

const toIsoDuration = (dur = '') => {
  const s = parseDurationSeconds(dur);
  if (!s) return 'PT0M';
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${sec ? `${sec}S` : ''}`;
};

const ytThumb = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

const site = readJson('site.json');
const albumsData = readJson('albums.json');
const pluginsData = readJson('plugins.json');
const loreData = readJson('lore.json');

const allTracks = [];
let totalSeconds = 0;
for (const album of albumsData.albums) {
  for (const t of album.tracks) {
    totalSeconds += parseDurationSeconds(t.duration);
    allTracks.push({
      ...t,
      albumId: album.id,
      albumTitle: album.title,
      playlistUrl: album.playlistUrl,
      accent: album.accent
    });
  }
}

const totalHours = totalSeconds >= 3600 ? `${Math.floor(totalSeconds / 3600)}+ hrs` : `${Math.round(totalSeconds / 60)} min`;
const latestTrack = allTracks.find((t) => t.id === albumsData.latestVideoId) || allTracks[0];
const mostPopularTrack = allTracks.find((t) => t.id === albumsData.featuredVideoId) || allTracks[1] || latestTrack;
const originTrack = allTracks.find((t) => t.id === 'Mp3LRYMXM9U') || allTracks[0];

const featuredPlayerHtml = `
  <div class="player-shell" id="player-shell">
    <div class="player-grid">
      <div class="lite-yt" id="featured-player">
        <img src="${ytThumb(latestTrack.id)}" alt="${esc(latestTrack.title)} thumbnail" loading="eager" />
        <button class="lite-play-btn" type="button" aria-label="Play ${esc(latestTrack.title)}">
          <span class="play-orb">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
          </span>
          <span class="play-caption">Click to Play Transmission · ${esc(latestTrack.duration)}</span>
        </button>
      </div>
      <div class="player-meta">
        <div>
          <div class="meta-badges">
            <span class="badge" id="player-code">${esc(latestTrack.code)}</span>
            <span class="badge badge-magenta" id="player-album">${esc(latestTrack.albumTitle)}</span>
          </div>
          <h3 class="player-title" id="player-title">${esc(latestTrack.title)}</h3>
          <p class="player-desc" id="player-desc">${esc(latestTrack.description)}</p>
          <div class="player-stats-line">
            <span id="player-dur">Duration: ${esc(latestTrack.duration)}</span>
            <span id="player-date">Transmitted: ${esc(latestTrack.published)}</span>
          </div>
        </div>

        <div>
          <div class="player-actions" style="margin-bottom:0.85rem">
            <a class="btn btn-yt btn-sm" id="player-yt-link" href="https://www.youtube.com/watch?v=${esc(latestTrack.id)}" target="_blank" rel="noopener noreferrer">Watch on YouTube ↗</a>
            <a class="btn btn-ghost btn-sm" id="player-pl-link" href="${esc(latestTrack.playlistUrl)}" target="_blank" rel="noopener noreferrer">Full Album Playlist</a>
          </div>
          <div class="quick-switch" aria-label="Quick switch transmissions">
            <button class="switch-btn active" type="button" data-video-id="${esc(latestTrack.id)}">Latest Signal</button>
            <button class="switch-btn" type="button" data-video-id="${esc(mostPopularTrack.id)}">Mars (Popular)</button>
            <button class="switch-btn" type="button" data-video-id="${esc(originTrack.id)}">The Sun</button>
            <button class="switch-btn" type="button" data-video-id="zy_w4Q5koD0">Dancing Robot</button>
          </div>
        </div>
      </div>
    </div>
  </div>`;

const albumsHtml = albumsData.albums
  .map((album) => {
    const coverId = album.tracks[0]?.id || latestTrack.id;
    const badgeClass =
      album.accent === 'emerald' ? 'badge-emerald' : album.accent === 'magenta' ? 'badge-magenta' : '';
    return `
    <article class="album-card accent-${esc(album.accent)}" data-album-id="${esc(album.id)}">
      <div>
        <div class="album-cover">
          <img src="${ytThumb(coverId)}" alt="${esc(album.title)} album artwork" loading="lazy" />
          <span class="album-count-tag">${album.tracks.length} ${album.tracks.length === 1 ? 'track' : 'tracks'}</span>
        </div>
        <div class="meta-badges">
          <span class="badge ${badgeClass}">${esc(album.code)}</span>
          <span class="badge">${esc(album.mood)}</span>
        </div>
        <h3>${esc(album.title)}</h3>
        <p>${esc(album.theme)}</p>
        <div class="album-xf-note">${esc(album.xenofaderNote)}</div>
      </div>
      <div class="album-footer">
        <span class="text-link">Filter Tracks ↓</span>
        <a class="btn btn-ghost btn-sm" href="${esc(album.playlistUrl)}" target="_blank" rel="noopener noreferrer">Play Playlist ↗</a>
      </div>
    </article>`;
  })
  .join('\n');

const tracksHtml = allTracks
  .map(
    (t) => `
    <article class="track-card${t.id === latestTrack.id ? ' is-active' : ''}" data-video-id="${esc(t.id)}">
      <button class="track-thumb" type="button" data-load-track="${esc(t.id)}" aria-label="Load ${esc(t.title)} in player">
        <img src="${ytThumb(t.id)}" alt="${esc(t.title)}" loading="lazy" />
        <span class="track-code">${esc(t.code)}</span>
        <span class="track-dur">${esc(t.duration)}</span>
        <span class="track-overlay-play" aria-hidden="true">
          <span class="mini-orb">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
          </span>
        </span>
      </button>
      <div class="track-body">
        <span class="track-album-tag">${esc(t.albumTitle)} · ${esc(t.published)}</span>
        <h3>${esc(t.title)}</h3>
        <p>${esc(t.description)}</p>
        <div class="track-links">
          <button class="text-link" type="button" data-load-track="${esc(t.id)}">Play Here →</button>
          <a class="text-link" href="https://www.youtube.com/watch?v=${esc(t.id)}" target="_blank" rel="noopener noreferrer">YouTube ↗</a>
        </div>
      </div>
    </article>`
  )
  .join('\n');

const pluginsHtml = pluginsData.plugins
  .map((p) => {
    const album = albumsData.albums.find((a) => a.id === p.featuredInAlbumId);
    const kindBadge =
      p.kind === 'Plugin + App' ? 'badge-emerald' : p.kind === 'Standalone App' ? 'badge-magenta' : '';
    const mediaHtml = p.image
      ? `<button class="plugin-media${p.isIcon ? ' is-icon' : ''}" type="button" data-zoom-img="${esc(p.image)}" data-zoom-title="${esc(p.name)}" data-zoom-code="${esc(p.code)}" data-zoom-desc="${esc(p.description)}" aria-label="Inspect ${esc(p.name)} interface">
           <img src="${esc(p.image)}" alt="${esc(p.name)} ${p.isIcon ? 'icon' : 'plugin interface'}" loading="lazy" />
           ${p.isIcon ? '' : '<span class="plugin-zoom-hint">Inspect UI ↗</span>'}
         </button>`
      : `<div class="plugin-media is-placeholder" aria-hidden="true">
           <span class="plugin-ph-code">${esc(p.code)}</span>
           <span class="plugin-ph-label">${esc(p.kind)}</span>
         </div>`;
    return `
    <article class="plugin-card${p.featured ? '' : ' is-hidden-xf'}" data-xf-cat="${esc(p.category)}" data-xf-featured="${p.featured ? 'true' : 'false'}">
      ${mediaHtml}
      <div class="plugin-body">
        <div class="plugin-top">
          <span class="badge">${esc(p.code)}</span>
          <span class="badge ${kindBadge}">${esc(p.kind)}</span>
        </div>
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.description)}</p>
        <div class="format-tags">
          ${(p.formats || []).map((f) => `<span class="format-tag">${esc(f)}</span>`).join('')}
        </div>
        <div class="track-links" style="margin-top:0.5rem">
          ${album ? `<button class="text-link" type="button" data-filter-album="${esc(album.id)}">In ${esc(album.title)} →</button>` : '<span></span>'}
          ${p.image && !p.isIcon ? `<button class="text-link" type="button" data-zoom-img="${esc(p.image)}" data-zoom-title="${esc(p.name)}" data-zoom-code="${esc(p.code)}" data-zoom-desc="${esc(p.description)}">Zoom UI</button>` : `<span style="font-family:var(--font-mono);font-size:0.7rem;color:var(--text-dim)">macOS</span>`}
        </div>
      </div>
    </article>`;
  })
  .join('\n');

const primaryPost = loreData.posts[0];
const extraPostsHtml = loreData.posts
  .slice(1)
  .map(
    (post) => `
    <article class="paired-card">
      <span class="badge badge-magenta">${esc(post.code)}</span>
      <h4 style="margin-top:0.6rem">${esc(post.title)}</h4>
      <p>${esc(post.excerpt)}</p>
      <a class="text-link" href="${esc(post.url)}" target="_blank" rel="noopener noreferrer">Read on Blogger ↗</a>
    </article>`
  )
  .join('\n');

const loreHtml = primaryPost
  ? `
  <div class="lore-grid">
    <article class="lore-card">
      <div class="lore-meta">
        <span class="badge badge-magenta">${esc(primaryPost.code)}</span>
        <span>${esc(primaryPost.published)}</span>
        <span>${esc(primaryPost.readTime)}</span>
      </div>
      <h3>${esc(primaryPost.title)}</h3>
      <div class="lore-story is-collapsed" id="lore-story">
        ${primaryPost.paragraphs
          .map((p, idx) => `<p class="${idx >= 6 ? 'lore-extra' : ''}">${esc(p)}</p>`)
          .join('\n        ')}
      </div>
      <div class="lore-actions">
        <button class="btn btn-primary btn-sm" id="lore-toggle" type="button">Read Full Transmission</button>
        <a class="btn btn-ghost btn-sm" href="${esc(primaryPost.url)}" target="_blank" rel="noopener noreferrer">Original Blogger Post ↗</a>
      </div>
    </article>

    <aside class="lore-side">
      <div class="paired-card">
        <span class="badge">Recommended Soundtrack</span>
        <img src="${ytThumb(primaryPost.pairedVideoId)}" alt="${esc(primaryPost.pairedLabel)}" loading="lazy" />
        <h4>${esc(primaryPost.pairedLabel)}</h4>
        <p>Start the journey right where the signal begins — press play while reading Log 01.</p>
        <button class="btn btn-primary btn-sm" style="width:100%" type="button" data-play-id="${esc(primaryPost.pairedVideoId)}">
          Play While Reading
        </button>
      </div>
      ${extraPostsHtml}
    </aside>
  </div>`
  : '';

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'MusicGroup',
      name: site.name,
      url: SITE_URL,
      genre: ['Space Ambient', 'Berlin School', 'Electronic', 'Cinematic Synthesizer'],
      description: site.subtitle,
      sameAs: [site.youtubeChannelUrl, site.bloggerUrl, site.facebookUrl].filter(Boolean)
    },
    ...albumsData.albums.map((a) => ({
      '@type': 'MusicAlbum',
      name: a.title,
      byArtist: { '@type': 'MusicGroup', name: site.name },
      numTracks: a.tracks.length,
      url: a.playlistUrl
    })),
    ...allTracks.map((t) => ({
      '@type': 'VideoObject',
      name: t.title,
      description: t.description,
      thumbnailUrl: [ytThumb(t.id)],
      uploadDate: t.published,
      duration: toIsoDuration(t.duration),
      embedUrl: `https://www.youtube.com/embed/${t.id}`,
      contentUrl: `https://www.youtube.com/watch?v=${t.id}`
    }))
  ]
};

const template = fs.readFileSync(path.join(ROOT, 'src', 'template.html'), 'utf8');
const inlineData = JSON.stringify({
  latestVideoId: latestTrack.id,
  featuredVideoId: mostPopularTrack.id,
  albums: albumsData.albums,
  plugins: pluginsData.plugins,
  lore: loreData.posts.map(({ paragraphs, ...rest }) => rest)
}).replace(/</g, '\\u003c');

const html = template
  .replaceAll('{{SITE_TITLE}}', 'Synthesizer Alien — Space Ambient Music, Solar System & XenoFader Lab')
  .replaceAll('{{META_DESCRIPTION}}', site.subtitle)
  .replaceAll('{{JSON_LD}}', JSON.stringify(jsonLd).replace(/</g, '\\u003c'))
  .replaceAll('{{YOUTUBE_SUBSCRIBE_URL}}', esc(site.youtubeSubscribeUrl))
  .replaceAll('{{YOUTUBE_CHANNEL_URL}}', esc(site.youtubeChannelUrl))
  .replaceAll('{{FACEBOOK_URL}}', esc(site.facebookUrl))
  .replaceAll('{{BLOGGER_URL}}', esc(site.bloggerUrl))
  .replaceAll('{{HANDLE}}', esc(site.handle))
  .replaceAll('{{TAGLINE}}', esc(site.tagline))
  .replaceAll('{{SUBTITLE}}', esc(site.subtitle))
  .replaceAll('{{LATEST_VIDEO_ID}}', esc(latestTrack.id))
  .replaceAll('{{ALBUM_COUNT}}', String(albumsData.albums.length))
  .replaceAll('{{TRACK_COUNT}}', String(allTracks.length))
  .replaceAll('{{TOTAL_HOURS}}', esc(totalHours))
  .replaceAll('{{FEATURED_PLAYER_HTML}}', featuredPlayerHtml)
  .replaceAll('{{ALBUMS_HTML}}', albumsHtml)
  .replaceAll('{{TRACKS_HTML}}', tracksHtml)
  .replaceAll('{{XENOFADER_INTRO}}', esc(pluginsData.intro))
  .replaceAll('{{XENOFADER_NOTE}}', esc(pluginsData.statusNote))
  .replaceAll('{{PLUGIN_COUNT}}', String(pluginsData.totalPlugins))
  .replaceAll('{{APP_COUNT}}', String(pluginsData.totalApps))
  .replaceAll('{{UNIQUE_TOOL_COUNT}}', String(pluginsData.plugins.length))
  .replaceAll('{{PLUGINS_HTML}}', pluginsHtml)
  .replaceAll('{{LORE_HTML}}', loreHtml)
  .replaceAll('{{INFLUENCES}}', esc(site.influences.join(', ')))
  .replaceAll('{{DISCLAIMER}}', esc(site.disclaimer))
  .replaceAll('{{LAST_SYNCED}}', esc(albumsData.lastSynced))
  .replaceAll('{{INLINE_DATA}}', inlineData);

fs.rmSync(DIST, { recursive: true, force: true });
copyDir(PUBLIC, DIST);
fs.writeFileSync(path.join(DIST, 'index.html'), html, 'utf8');

// sitemap.xml & robots.txt
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}/</loc>
    <lastmod>${albumsData.lastSynced}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemap, 'utf8');
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`, 'utf8');

// Cloudflare Pages headers (security + fast caching)
const headers = `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/styles.css
  Cache-Control: public, max-age=86400

/app.js
  Cache-Control: public, max-age=86400
`;
fs.writeFileSync(path.join(DIST, '_headers'), headers, 'utf8');

console.log(`Built dist/ successfully: ${albumsData.albums.length} albums, ${allTracks.length} tracks (${totalHours}), ${loreData.posts.length} lore post(s).`);
