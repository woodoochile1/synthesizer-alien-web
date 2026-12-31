import fs from 'node:fs';
import path from 'node:path';

/**
 * Zero-dependency auto-sync for Synthesizer Alien.
 * Pulls new uploads from each YouTube playlist RSS feed + Blogger JSON feed
 * and merges them into data/albums.json and data/lore.json without overwriting
 * any hand-edited metadata.
 */

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA = path.join(ROOT, 'data');

const readJson = (name) => JSON.parse(fs.readFileSync(path.join(DATA, name), 'utf8'));
const writeJson = (name, obj) => fs.writeFileSync(path.join(DATA, name), JSON.stringify(obj, null, 2) + '\n', 'utf8');

const stripTags = (s = '') =>
  s
    .replace(/<\/(p|div|h\d|br|li)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();

function parseYoutubeRss(xml) {
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => m[1]);
  return entries.map((block) => {
    const id = (block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1] || '';
    const title = stripTags((block.match(/<title>([^<]*)<\/title>/) || [])[1] || '');
    const published = ((block.match(/<published>([^<]+)<\/published>/) || [])[1] || '').slice(0, 10);
    const rawDesc = (block.match(/<media:description>([\s\S]*?)<\/media:description>/) || [])[1] || '';
    const cleanDesc = stripTags(rawDesc).replace(/\s+/g, ' ').slice(0, 200);
    return { id, title, published, description: cleanDesc };
  }).filter((v) => v.id);
}

async function syncYouTube(albumsData) {
  let added = 0;
  let latestId = albumsData.latestVideoId;
  let latestDate = '';

  for (const album of albumsData.albums) {
    for (const t of album.tracks) {
      if (t.published > latestDate) {
        latestDate = t.published;
        latestId = t.id;
      }
    }
  }

  for (const album of albumsData.albums) {
    if (!album.playlistId) continue;
    const url = `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(album.playlistId)}`;
    const res = await fetch(url);
    if (!res.ok) {
      console.warn(`Skipping playlist ${album.title}: HTTP ${res.status}`);
      continue;
    }
    const items = parseYoutubeRss(await res.text());
    const existingIds = new Set(album.tracks.map((t) => t.id));
    for (const item of items) {
      if (existingIds.has(item.id)) continue;
      const prefix = album.id === 'solar-system' ? 'SOL' : album.id === 'alien-healing-songs' ? 'HLG' : 'BOT';
      album.tracks.unshift({
        id: item.id,
        code: `${prefix}-${String(album.tracks.length + 1).padStart(2, '0')}`,
        title: item.title,
        duration: 'YouTube',
        published: item.published || new Date().toISOString().slice(0, 10),
        moods: [album.mood],
        description: item.description || `New transmission from ${album.title}.`
      });
      existingIds.add(item.id);
      added++;
      if (item.published >= latestDate) {
        latestDate = item.published;
        latestId = item.id;
      }
      console.log(`+ Added YouTube track to ${album.title}: ${item.title} (${item.id})`);
    }
  }

  albumsData.latestVideoId = latestId;
  albumsData.lastSynced = new Date().toISOString().slice(0, 10);
  writeJson('albums.json', albumsData);
  return added;
}

async function syncBlogger(site, loreData) {
  const feedUrl = `${site.bloggerUrl.replace(/\/$/, '')}/feeds/posts/default?alt=json&max-results=50`;
  const res = await fetch(feedUrl);
  if (!res.ok) {
    console.warn(`Skipping Blogger sync: HTTP ${res.status}`);
    return 0;
  }
  const json = await res.json();
  const entries = json?.feed?.entry || [];
  const existingUrls = new Set(loreData.posts.map((p) => p.url));
  let added = 0;

  for (const e of entries) {
    const link = (e.link || []).find((l) => l.rel === 'alternate')?.href || '';
    if (!link || existingUrls.has(link)) continue;
    const title = e.title?.$t || 'Untitled Log';
    const published = (e.published?.$t || '').slice(0, 10);
    const body = stripTags(e.content?.$t || e.summary?.$t || '');
    const paragraphs = body.split(/\n\s*\n+/).map((p) => p.trim()).filter(Boolean);
    const excerpt = (paragraphs[0] || '').slice(0, 210);
    const nextNum = loreData.posts.length + 1;
    loreData.posts.push({
      id: `log-${String(nextNum).padStart(2, '0')}`,
      code: `LOG ${String(nextNum).padStart(2, '0')}`,
      title,
      published,
      readTime: `${Math.max(1, Math.round(body.split(/\s+/).length / 200))} min read`,
      url: link,
      pairedVideoId: 'Mp3LRYMXM9U',
      pairedLabel: 'SUN: Journey to the Burning Star',
      excerpt,
      paragraphs
    });
    existingUrls.add(link);
    added++;
    console.log(`+ Added Blogger log: ${title}`);
  }

  loreData.lastSynced = new Date().toISOString().slice(0, 10);
  writeJson('lore.json', loreData);
  return added;
}

const site = readJson('site.json');
const albumsData = readJson('albums.json');
const loreData = readJson('lore.json');

const ytAdded = await syncYouTube(albumsData);
const blogAdded = await syncBlogger(site, loreData);
console.log(`Sync complete. New tracks: ${ytAdded}, new blog posts: ${blogAdded}.`);
