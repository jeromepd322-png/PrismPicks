import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const VALID_TYPES = new Set(['movie', 'music', 'book']);
const ALLOWED_IMAGE_HOSTS = ['upload.wikimedia.org', 'mzstatic.com'];

interface EnrichmentResult {
  status: 'live' | 'cached';
  bannerUrl: string | null;
  wikipediaUrl: string | null;
  wikipediaSummary: string | null;
  previewAudioUrl: string | null;
  appleMusicUrl: string | null;
  openLibraryUrl: string | null;
  pageCount: number | null;
  publisher: string | null;
  fetchedAt: string;
}

const enrichCache = new Map<string, EnrichmentResult>();

function isAllowedImageHost(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_IMAGE_HOSTS.some(
      (host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`)
    );
  } catch {
    return false;
  }
}

async function fetchJsonSafe(url: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'PrismPicks/1.0 (https://prismpicks.app)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function fetchEnrichment(
  rawTitle: string,
  rawType: string,
  rawCreator: string,
  wikiSlugOverride?: string
): Promise<EnrichmentResult> {
  const cacheKey = `${rawType}:${rawTitle}:${rawCreator}:${wikiSlugOverride ?? ''}`;
  const cached = enrichCache.get(cacheKey);
  if (cached) return cached;

  const result: EnrichmentResult = {
    status: 'cached',
    bannerUrl: null,
    wikipediaUrl: null,
    wikipediaSummary: null,
    previewAudioUrl: null,
    appleMusicUrl: null,
    openLibraryUrl: null,
    pageCount: null,
    publisher: null,
    fetchedAt: new Date().toISOString(),
  };

  const wikiSlug = encodeURIComponent(
    (wikiSlugOverride || rawTitle).trim().replace(/\s+/g, '_')
  );
  const wikiPromise = fetchJsonSafe(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${wikiSlug}`
  );

  const secondaryPromise =
    rawType === 'music'
      ? fetchJsonSafe(
          `https://itunes.apple.com/search?term=${encodeURIComponent(
            `${rawTitle} ${rawCreator}`
          )}&media=music&limit=1`
        )
      : rawType === 'book'
        ? fetchJsonSafe(
            `https://openlibrary.org/search.json?title=${encodeURIComponent(rawTitle)}&limit=1`
          )
        : Promise.resolve(null);

  const [wikiData, secondaryData] = await Promise.all([wikiPromise, secondaryPromise]);

  if (wikiData) {
    if (typeof wikiData.extract === 'string' && wikiData.extract.length > 0) {
      result.status = 'live';
      result.wikipediaSummary = wikiData.extract.slice(0, 380);
    }
    const contentUrls = wikiData.content_urls as { desktop?: { page?: string } } | undefined;
    if (contentUrls?.desktop?.page) {
      result.wikipediaUrl = contentUrls.desktop.page;
    }
    const thumb = wikiData.thumbnail as { source?: string } | undefined;
    const orig = wikiData.originalimage as { source?: string } | undefined;
    const rawWikiImage = orig?.source || thumb?.source;
    if (typeof rawWikiImage === 'string' && isAllowedImageHost(rawWikiImage)) {
      result.status = 'live';
      result.bannerUrl = `/api/media/image-proxy?url=${encodeURIComponent(rawWikiImage)}`;
    }
  }

  if (rawType === 'music' && secondaryData && Array.isArray(secondaryData.results)) {
    const first = secondaryData.results[0] as Record<string, unknown> | undefined;
    if (first) {
      result.status = 'live';
      if (typeof first.previewUrl === 'string') {
        result.previewAudioUrl = first.previewUrl;
      }
      if (typeof first.artworkUrl100 === 'string') {
        const hiResArt = first.artworkUrl100.replace(/100x100bb\./, '600x600bb.');
        if (isAllowedImageHost(hiResArt)) {
          result.bannerUrl = `/api/media/image-proxy?url=${encodeURIComponent(hiResArt)}`;
        }
      }
      if (typeof first.collectionViewUrl === 'string') {
        result.appleMusicUrl = first.collectionViewUrl;
      } else if (typeof first.trackViewUrl === 'string') {
        result.appleMusicUrl = first.trackViewUrl;
      }
    }
  }

  if (rawType === 'book' && secondaryData && Array.isArray(secondaryData.docs)) {
    const first = secondaryData.docs[0] as Record<string, unknown> | undefined;
    if (first) {
      result.status = 'live';
      if (typeof first.number_of_pages_median === 'number') {
        result.pageCount = first.number_of_pages_median;
      }
      if (Array.isArray(first.publisher) && typeof first.publisher[0] === 'string') {
        result.publisher = first.publisher[0];
      }
      if (typeof first.key === 'string') {
        result.openLibraryUrl = `https://openlibrary.org${first.key}`;
      }
    }
  }

  if (result.status === 'live') {
    enrichCache.set(cacheKey, result);
  }
  return result;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'prismpicks-api' });
  });

  app.get('/api/media/enrich', async (req, res) => {
    const rawTitle = typeof req.query.title === 'string' ? req.query.title.trim() : '';
    const rawType = typeof req.query.type === 'string' ? req.query.type.trim() : '';
    const rawCreator = typeof req.query.creator === 'string' ? req.query.creator.trim() : '';
    const rawSlug = typeof req.query.wikiSlug === 'string' ? req.query.wikiSlug.trim() : undefined;

    if (!rawTitle || rawTitle.length > 120 || !VALID_TYPES.has(rawType)) {
      res.status(400).json({ error: 'Invalid title or media type parameter.' });
      return;
    }

    const result = await fetchEnrichment(rawTitle, rawType, rawCreator, rawSlug);
    res.json(result);
  });

  app.get('/api/media/image-proxy', async (req, res) => {
    const targetUrl = typeof req.query.url === 'string' ? req.query.url : '';
    if (!targetUrl || !isAllowedImageHost(targetUrl)) {
      res.status(400).json({ error: 'Disallowed image source host.' });
      return;
    }

    try {
      const upstream = await fetch(targetUrl, {
        headers: { 'User-Agent': 'PrismPicks/1.0 (https://prismpicks.app)' },
        signal: AbortSignal.timeout(5000),
      });
      if (!upstream.ok) {
        res.status(404).end();
        return;
      }
      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      if (!contentType.startsWith('image/')) {
        res.status(400).end();
        return;
      }
      const buffer = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buffer);
    } catch {
      res.status(502).end();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PrismPicks server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
