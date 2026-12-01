import type { LyricsData, SyncedLyricLine } from '@/types/music';
import { storage } from '@/utils/storage';

const LRCLIB_URL = 'https://lrclib.net/api/get';

export const lyricsService = {
  /**
   * Fetch synced or plain lyrics for a track
   */
  async getLyrics(title: string, artist: string, durationSec: number): Promise<LyricsData> {
    const cacheKey = `lyrics_${title}_${artist}`.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const cached = storage.session.get<LyricsData | null>(cacheKey, null);
    if (cached) return cached;

    // Clean search terms (strip (feat. ...), [Remastered], etc.)
    const cleanTitle = title.replace(/\(.*?\)|\[.*?\]/g, '').trim();
    const cleanArtist = artist.split(',')[0].replace(/\(.*?\)/g, '').trim();

    try {
      const params = new URLSearchParams({
        track_name: cleanTitle,
        artist_name: cleanArtist,
        duration: Math.round(durationSec).toString(),
      });

      const res = await fetch(`${LRCLIB_URL}?${params.toString()}`, {
        headers: { 'User-Agent': 'ZunioMusicWeb/1.0' },
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) {
        // Try fallback search without strict duration
        const searchRes = await fetch(
          `https://lrclib.net/api/search?q=${encodeURIComponent(`${cleanTitle} ${cleanArtist}`)}`,
          { signal: AbortSignal.timeout(5000) }
        );
        if (searchRes.ok) {
          const list = await searchRes.json();
          if (Array.isArray(list) && list.length > 0) {
            const best = list[0];
            const parsed = this.parseLrcData(best.syncedLyrics, best.plainLyrics);
            storage.session.set(cacheKey, parsed);
            return parsed;
          }
        }
        return { synced: false, lines: [], plainText: 'No lyrics available for this track.' };
      }

      const data = await res.json();
      const parsed = this.parseLrcData(data.syncedLyrics, data.plainLyrics);
      storage.session.set(cacheKey, parsed);
      return parsed;
    } catch (e) {
      console.warn('[Zunio Lyrics] Failed to fetch lyrics:', e);
      return { synced: false, lines: [], plainText: 'No lyrics available for this track.' };
    }
  },

  /**
   * Parse LRC text with [mm:ss.xx] timestamps
   */
  parseLrcData(syncedLyrics?: string | null, plainLyrics?: string | null): LyricsData {
    if (syncedLyrics && syncedLyrics.trim()) {
      const lines: SyncedLyricLine[] = [];
      const rawLines = syncedLyrics.split('\n');

      for (const line of rawLines) {
        const match = line.match(/^\[(\d{2}):(\d{2})\.(\d{2,3})\](.*)$/);
        if (match) {
          const mins = parseInt(match[1], 10);
          const secs = parseInt(match[2], 10);
          const msFraction = match[3];
          const ms = msFraction.length === 2 ? parseInt(msFraction, 10) * 10 : parseInt(msFraction, 10);
          const totalMs = mins * 60 * 1000 + secs * 1000 + ms;
          const text = match[4].trim();
          if (text) {
            lines.push({ timeMs: totalMs, text });
          }
        }
      }

      if (lines.length > 0) {
        return {
          synced: true,
          lines: lines.sort((a, b) => a.timeMs - b.timeMs),
          plainText: plainLyrics || lines.map((l) => l.text).join('\n'),
        };
      }
    }

    if (plainLyrics && plainLyrics.trim()) {
      return {
        synced: false,
        lines: [],
        plainText: plainLyrics.trim(),
      };
    }

    return {
      synced: false,
      lines: [],
      plainText: 'Lyrics unavailable for this track.',
    };
  },
};
