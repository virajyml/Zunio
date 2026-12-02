import type { Track, Album, Playlist, Shelf, StreamUrls, ArtistDetails } from '@/types/music';
import { decryptSaavnUrl } from '@/utils/crypto';
import { sanitizeHtml } from '@/utils/formatters';
import { storage } from '@/utils/storage';

const API_BASE = typeof window !== 'undefined' ? '/api/saavn/api.php' : 'https://www.jiosaavn.com/api.php';

// In-memory cache
const memCache = new Map<string, { data: any; expiresAt: number }>();

function getCached<T>(key: string): T | null {
  const now = Date.now();
  const mem = memCache.get(key);
  if (mem && mem.expiresAt > now) return mem.data as T;

  const session = storage.session.get<{ data: T; expiresAt: number } | null>(`cache_v3_${key}`, null);
  if (session && session.expiresAt > now) {
    memCache.set(key, session);
    return session.data;
  }
  return null;
}

function setCached<T>(key: string, data: T, ttlSec = 300): void {
  const expiresAt = Date.now() + ttlSec * 1000;
  const entry = { data, expiresAt };
  memCache.set(key, entry);
  storage.session.set(`cache_v3_${key}`, entry);
}

function buildStreamUrls(decryptedBaseUrl: string): StreamUrls | undefined {
  if (!decryptedBaseUrl) return undefined;
  const cleanBase = decryptedBaseUrl.replace(/_(96|160|320)\.mp4$/, '');
  return {
    '96k': `${cleanBase}_96.mp4`,
    '160k': `${cleanBase}_160.mp4`,
    '320k': `${cleanBase}_320.mp4`,
  };
}

function mapRawSong(raw: any): Track {
  const title = sanitizeHtml(raw.title || raw.song || 'Unknown Track');
  const artist = sanitizeHtml(
    raw.more_info?.artistMap?.primary_artists?.map((a: any) => a.name).join(', ') ||
    raw.more_info?.music ||
    raw.primary_artists ||
    raw.subtitle ||
    'Unknown Artist'
  );
  const album = sanitizeHtml(raw.more_info?.album || raw.album || 'Single');
  const duration = parseInt(raw.more_info?.duration || raw.duration || '0', 10);
  
  let artworkUrl = raw.image || raw.more_info?.image || '';
  if (artworkUrl) {
    artworkUrl = artworkUrl.replace(/50x50|150x150/, '500x500');
  }

  let streamUrls: StreamUrls | undefined = undefined;
  let directStreamUrl: string | undefined = undefined;
  const enc = raw.more_info?.encrypted_media_url || raw.encrypted_media_url;
  if (enc) {
    const decrypted = decryptSaavnUrl(enc);
    if (decrypted) {
      streamUrls = buildStreamUrls(decrypted);
      directStreamUrl = streamUrls ? streamUrls['320k'] : decrypted;
    }
  }

  return {
    id: raw.id,
    title,
    artist,
    album,
    albumId: raw.more_info?.album_id || raw.album_id,
    artistId: raw.more_info?.artistMap?.primary_artists?.[0]?.id,
    duration,
    artworkUrl,
    streamUrls,
    directStreamUrl,
    streamSource: 'zunio-cobalt',
  };
}

function mapRawAlbum(raw: any): Album {
  let artworkUrl = raw.image || '';
  if (artworkUrl) {
    artworkUrl = artworkUrl.replace(/50x50|150x150/, '500x500');
  }
  return {
    id: raw.id,
    title: sanitizeHtml(raw.title || raw.name || 'Unknown Album'),
    artist: sanitizeHtml(raw.music || raw.artist || raw.primary_artists || 'Various Artists'),
    year: raw.year,
    artworkUrl,
    trackCount: parseInt(raw.more_info?.song_pids ? raw.more_info.song_pids.split(', ').length : raw.song_count || '1', 10),
  };
}

function deduplicateSearchResults(tracks: Track[]): Track[] {
  const seen = new Set<string>();
  return tracks.filter((t) => {
    if (!t || !t.id || !t.title) return false;
    const cleanTitle = t.title.toLowerCase().replace(/\(.*?\)|\[.*?\]/g, '').trim();
    const primaryArtist = t.artist.split(',')[0].replace(/\(.*?\)/g, '').trim().toLowerCase();
    const key = `${cleanTitle}::${primaryArtist}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function deduplicateTracks(tracks: Track[]): Track[] {
  const seenIds = new Set<string>();
  const seenArtists = new Set<string>();
  const seenTitles = new Set<string>();
  const seenArt = new Set<string>();

  return tracks.filter((t) => {
    if (!t || !t.id || !t.title) return false;
    if (seenIds.has(t.id)) return false;

    // Clean title without extra feats or remasters
    const cleanTitle = t.title.toLowerCase().replace(/\(.*?\)|\[.*?\]/g, '').trim();
    if (seenTitles.has(cleanTitle)) return false;

    // Primary artist
    const primaryArtist = t.artist.split(',')[0].replace(/\(.*?\)/g, '').trim().toLowerCase();
    if (primaryArtist && seenArtists.has(primaryArtist)) return false;

    // Reject repeating compilation album artwork (e.g. repeated "Trending Love Songs" covers)
    if (t.artworkUrl && seenArt.has(t.artworkUrl)) return false;

    seenIds.add(t.id);
    seenTitles.add(cleanTitle);
    if (primaryArtist) seenArtists.add(primaryArtist);
    if (t.artworkUrl) seenArt.add(t.artworkUrl);

    return true;
  });
}

// Curated artist-to-vibe/niche/viral neighbor graph for Spotify-like radio & "Because You Listened to"
const VIBE_NEIGHBORS: Record<string, string[]> = {
  'the weeknd': ['Don Toliver', 'Brent Faiyaz', 'Chase Atlantic', 'Frank Ocean', 'Bryson Tiller', 'SZA', '6LACK'],
  'drake': ['21 Savage', 'Travis Scott', 'Future', 'Brent Faiyaz', 'PARTYNEXTDOOR', 'J. Cole', 'Baby Keem'],
  'travis scott': ['Don Toliver', 'Playboi Carti', 'Future', 'Metro Boomin', '21 Savage', 'Yeat', 'A$AP Rocky'],
  'kendrick lamar': ['J. Cole', 'Baby Keem', 'Tyler, The Creator', 'Vince Staples', 'Joey Bada$$', 'Denzel Curry'],
  'eminem': ['50 Cent', 'Dr. Dre', 'Kendrick Lamar', 'J. Cole', 'NF', 'Logic', 'Joyner Lucas'],
  'sabrina carpenter': ['Chappell Roan', 'Olivia Rodrigo', 'Gracie Abrams', 'Tate McRae', 'Ariana Grande', 'Madison Beer'],
  'ariana grande': ['Sabrina Carpenter', 'SZA', 'Victoria Monet', 'Madison Beer', 'Tate McRae', 'Summer Walker'],
  'billie eilish': ['Lorde', 'Lana Del Rey', 'Clairo', 'beabadoobee', 'Gracie Abrams', 'Conan Gray'],
  'taylor swift': ['Gracie Abrams', 'Olivia Rodrigo', 'Sabrina Carpenter', 'Lorde', 'Phoebe Bridgers', 'Maisie Peters'],
  'post malone': ['Khalid', 'Swae Lee', 'The Kid LAROI', 'Juice WRLD', 'Morgan Wallen', 'Benson Boone'],
  'bruno mars': ['Anderson .Paak', 'Silk Sonic', 'The Weeknd', 'Charlie Puth', 'Khalid', 'Justin Timberlake'],
  'arctic monkeys': ['The Neighbourhood', 'Tame Impala', 'Cage The Elephant', 'Chase Atlantic', 'The Strokes', 'Glass Animals'],
  'wham!': ['George Michael', 'Tears For Fears', 'Duran Duran', 'a-ha', 'Cyndi Lauper', 'Michael Bublé'],
  'sam fender': ['Noah Kahan', 'Olivia Dean', 'Hozier', 'Declan McKenna', 'Holly Humberstone', 'Catfish and the Bottlemen'],
  'noah kahan': ['Hozier', 'Zach Bryan', 'Sam Fender', 'Gracie Abrams', 'Lizzy McAlpine', 'Lord Huron'],
};

const VIRAL_NICHE_POOL = [
  'Frank Ocean Pink + White',
  'Tame Impala The Less I Know The Better',
  'The Neighbourhood Sweater Weather',
  'Chase Atlantic Swim',
  'Brent Faiyaz Clouded',
  'Don Toliver No Idea',
  'Glass Animals Heat Waves',
  'SZA Snooze',
  'Chappell Roan Good Luck Babe',
  'Tyler The Creator See You Again',
];

function getRelatedArtists(artistName: string): string[] {
  const clean = artistName.split(',')[0].replace(/\(.*?\)/g, '').trim().toLowerCase();
  if (VIBE_NEIGHBORS[clean]) {
    return VIBE_NEIGHBORS[clean];
  }
  // Partial match fallback
  for (const [key, list] of Object.entries(VIBE_NEIGHBORS)) {
    if (clean.includes(key) || key.includes(clean)) {
      return list;
    }
  }
  return [];
}

export const musicEngine = {
  /**
   * Fetch diverse tracks across multiple queries guaranteeing 1 track per artist
   */
  async fetchDiverseTracks(queries: string[]): Promise<Track[]> {
    try {
      const settled = await Promise.allSettled(
        queries.map(async (q) => {
          const results = await this.searchTracks(q, 1, 2);
          return results[0] || null;
        })
      );

      const tracks = settled
        .filter((r): r is PromiseFulfilledResult<Track> => r.status === 'fulfilled' && Boolean(r.value))
        .map((r) => r.value);

      return deduplicateTracks(tracks);
    } catch {
      return [];
    }
  },
  /**
   * Search tracks
   */
  async searchTracks(query: string, page = 1, count = 20): Promise<Track[]> {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const cacheKey = `search_${trimmed}_${page}_${count}`;
    const cached = getCached<Track[]>(cacheKey);
    if (cached) return cached;

    try {
      const url = `${API_BASE}?__call=search.getResults&_format=json&_marker=0&api_version=4&ctx=web6dot0&n=${count}&p=${page}&q=${encodeURIComponent(trimmed)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rawResults = (data.results || []).map(mapRawSong).filter((t: Track) => Boolean(t.id));
      const results = deduplicateSearchResults(rawResults);
      if (results.length > 0) {
        setCached(cacheKey, results, 600);
        return results;
      }
      throw new Error('Empty search results');
    } catch (err) {
      console.warn('[Zunio MusicEngine] Search network error:', err);
      return this.getFallbackCatalog().filter(
        (t) =>
          t.title.toLowerCase().includes(trimmed.toLowerCase()) ||
          t.artist.toLowerCase().includes(trimmed.toLowerCase()) ||
          t.album.toLowerCase().includes(trimmed.toLowerCase())
      );
    }
  },

  /**
   * Search albums
   */
  async searchAlbums(query: string, count = 10): Promise<Album[]> {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const cacheKey = `albums_${trimmed}_${count}`;
    const cached = getCached<Album[]>(cacheKey);
    if (cached) return cached;

    try {
      const url = `${API_BASE}?__call=search.getAlbumResults&_format=json&_marker=0&api_version=4&ctx=web6dot0&n=${count}&p=1&q=${encodeURIComponent(trimmed)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const results = (data.results || []).map(mapRawAlbum);
      setCached(cacheKey, results, 600);
      return results;
    } catch {
      return [];
    }
  },

  /**
   * Autocomplete suggestions
   */
  async getSuggestions(query: string): Promise<string[]> {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const cacheKey = `sugg_${trimmed}`;
    const cached = getCached<string[]>(cacheKey);
    if (cached) return cached;

    try {
      const url = `${API_BASE}?__call=autocomplete.get&_format=json&_marker=0&ctx=web6dot0&query=${encodeURIComponent(trimmed)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      const data = await res.json();
      const suggestions: string[] = [];
      if (data.songs?.data) {
        data.songs.data.slice(0, 5).forEach((s: any) => suggestions.push(sanitizeHtml(s.title)));
      }
      if (data.albums?.data) {
        data.albums.data.slice(0, 3).forEach((a: any) => suggestions.push(sanitizeHtml(a.title)));
      }
      if (data.artists?.data) {
        data.artists.data.slice(0, 3).forEach((ar: any) => suggestions.push(sanitizeHtml(ar.name)));
      }
      const seenSugg = new Set<string>();
      const unique = suggestions.filter((s) => {
        const k = s.toLowerCase().trim();
        if (!k || seenSugg.has(k)) return false;
        seenSugg.add(k);
        return true;
      });
      setCached(cacheKey, unique, 300);
      return unique;
    } catch {
      return [];
    }
  },

  /**
   * Record artist interaction for dynamic vibe matching & notify listeners
   */
  recordArtistVibe(artistName: string): void {
    if (!artistName) return;
    const clean = artistName.split(',')[0].replace(/\(.*?\)/g, '').trim();
    if (clean && clean.toLowerCase() !== 'unknown artist') {
      storage.set('vibe_artist', {
        name: clean,
        timestamp: Date.now(),
      });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('clox:vibe-updated', { detail: clean }));
      }
    }
  },

  /**
   * Build Spotify-style smart recommendations (same vibe + viral/niche neighbors)
   */
  async getSmartRecommendations(seedTrack: Track, excludeIds: string[] = []): Promise<Track[]> {
    const primaryArtist = seedTrack.artist.split(',')[0].replace(/\(.*?\)/g, '').trim();
    const excludeSet = new Set([seedTrack.id, ...excludeIds]);
    const related = getRelatedArtists(primaryArtist);

    const queries: string[] = [];
    if (related.length > 0) {
      // Mix 2 tracks from the same artist + 1 from each vibe neighbor
      queries.push(`${primaryArtist}`);
      related.slice(0, 6).forEach((rel) => queries.push(`${rel} hits`));
    } else if (primaryArtist && primaryArtist.toLowerCase() !== 'unknown artist') {
      queries.push(`${primaryArtist}`);
      queries.push(`${primaryArtist} radio`);
      // Mix in curated viral/niche tracks
      VIRAL_NICHE_POOL.slice(0, 5).forEach((q) => queries.push(q));
    } else {
      VIRAL_NICHE_POOL.slice(0, 7).forEach((q) => queries.push(q));
    }

    try {
      const settled = await Promise.allSettled(
        queries.map((q) => this.searchTracks(q, 1, 4))
      );
      const collected: Track[] = [];
      for (const res of settled) {
        if (res.status === 'fulfilled' && res.value.length > 0) {
          for (const t of res.value) {
            if (!excludeSet.has(t.id)) {
              collected.push(t);
              break;
            }
          }
        }
      }
      return deduplicateTracks(collected).filter((t) => !excludeSet.has(t.id));
    } catch {
      return [];
    }
  },

  /**
   * Build the "Because You Listened to [Artist]" shelf independently for live refreshes
   */
  async getVibeShelf(artistName?: string): Promise<Shelf> {
    const vibe = storage.get<{ name: string; timestamp: number } | null>('vibe_artist', null);
    const targetVibeArtist = artistName || vibe?.name || 'The Weeknd';
    const related = getRelatedArtists(targetVibeArtist);

    const queries = related.length > 0
      ? [targetVibeArtist, ...related.slice(0, 7)]
      : [targetVibeArtist, ...VIRAL_NICHE_POOL.slice(0, 6)];

    const vibeSongs = await this.fetchDiverseTracks(queries);
    return {
      id: 'vibe-match',
      title: `Because You Listened to ${targetVibeArtist}`,
      subtitle: `Similar vibe, viral & niche picks inspired by ${targetVibeArtist}`,
      type: 'track',
      badge: 'VIBE MATCH',
      items: vibeSongs.length > 0 ? vibeSongs : this.getFallbackCatalog().slice(0, 6),
    };
  },

  /**
   * Curated Shelves:
   * 1. Today's Top Hits (Trending Now) - Strictly 1 song per distinct artist
   * 2. English GOATs / Hall of Fame - Strictly 1 song per global legend
   * 3. All-Time Favorites - Timeless multi-platinum anthems
   * 4. Vibe Match (dynamic based on last searched/played artist)
   */
  async getDiscoverShelves(): Promise<Shelf[]> {
    const shelves: Shelf[] = [];

    // Check user's recent vibe artist
    const vibe = storage.get<{ name: string; timestamp: number } | null>('vibe_artist', null);
    const targetVibeArtist = vibe?.name || 'The Weeknd';

    try {
      // 1. Today's Top Hits (Matching user reference: Ariana Grande, ADÉLA, Sam Fender, Noah Kahan, plus Billie Eilish, Sabrina Carpenter, Bruno Mars, Benson Boone, Teddy Swims, The Weeknd, Kendrick Lamar)
      const trendingQueries = [
        'hate that i made you love me Ariana Grande',
        'Aint In LA ADELA',
        'Rein Me In Sam Fender',
        'Orbiter Noah Kahan',
        'Birds of a feather Billie Eilish',
        'Espresso Sabrina Carpenter',
        'Die With A Smile Bruno Mars',
        'Beautiful Things Benson Boone',
        'Lose Control Teddy Swims',
        'Timeless The Weeknd',
        'Not Like Us Kendrick Lamar',
        'Cruel Summer Taylor Swift',
        'Houdini Dua Lipa',
        'Too Sweet Hozier',
      ];
      const trendingSongs = await this.fetchDiverseTracks(trendingQueries);
      shelves.push({
        id: 'trending-now',
        title: "Today's Top Hits",
        subtitle: 'The hottest global records dominating streaming charts right now',
        type: 'track',
        badge: 'TRENDING',
        items: trendingSongs.length > 0 ? trendingSongs : this.getFallbackCatalog().slice(0, 8),
      });

      // 2. English GOATs / Hall of Fame (Titans of global music, strictly 1 top song per distinct legend)
      const goatQueries = [
        'Starboy The Weeknd',
        'Gods Plan Drake',
        'FEIN Travis Scott',
        'Mockingbird Eminem',
        'HUMBLE Kendrick Lamar',
        'Circles Post Malone',
        'Flashing Lights Kanye West',
        'Stay Justin Bieber',
        'Locked Out of Heaven Bruno Mars',
        'bad guy Billie Eilish',
        'Blank Space Taylor Swift',
        'Levitating Dua Lipa',
        'Shape of You Ed Sheeran',
      ];
      const goatedSongs = await this.fetchDiverseTracks(goatQueries);
      shelves.push({
        id: 'english-goats',
        title: 'English GOATs / Hall of Fame',
        subtitle: 'The certified titans of global music: Drake, The Weeknd, Travis Scott, Taylor Swift, Post Malone & more',
        type: 'track',
        badge: 'GOATED',
        items: goatedSongs.length > 0 ? goatedSongs : this.getFallbackCatalog(),
      });

      // 3. Dynamic Vibe Match: "Because You Listened to [Artist]"
      const vibeShelf = await this.getVibeShelf(targetVibeArtist);
      shelves.push(vibeShelf);

      // 4. All-Time Favorites
      const allTimeQueries = [
        'Bohemian Rhapsody Queen',
        'Billie Jean Michael Jackson',
        'Smells Like Teen Spirit Nirvana',
        'In The End Linkin Park',
        'Get Lucky Daft Punk',
        'Viva La Vida Coldplay',
        'Do I Wanna Know Arctic Monkeys',
        'Back In Black AC DC',
        'Hotel California Eagles',
        'Sweet Child O Mine Guns N Roses',
      ];
      const allTimeSongs = await this.fetchDiverseTracks(allTimeQueries);
      shelves.push({
        id: 'all-time-favorites',
        title: 'All-Time Favorites',
        subtitle: 'Timeless anthems with over 1 billion streams that never get old',
        type: 'track',
        badge: 'ALL TIME',
        items: allTimeSongs.length > 0 ? allTimeSongs : this.getFallbackCatalog(),
      });

      return shelves;
    } catch (err) {
      console.warn('[Zunio MusicEngine] Error assembling discover shelves:', err);
      const fallback = this.getFallbackCatalog();
      return [
        {
          id: 'trending-now',
          title: "Today's Top Hits",
          subtitle: 'The hottest global releases on rotation',
          type: 'track',
          badge: 'TRENDING',
          items: fallback.slice(0, 5),
        },
        {
          id: 'english-goats',
          title: 'English GOATs / Hall of Fame',
          subtitle: 'Iconic world-class hits',
          type: 'track',
          badge: 'GOATED',
          items: fallback,
        },
        {
          id: 'all-time-favorites',
          title: 'All-Time Favorites',
          subtitle: 'Classic rotation',
          type: 'track',
          badge: 'ALL TIME',
          items: fallback.slice(1, 6),
        },
      ];
    }
  },

  /**
   * Full Artist Discography Lookup (Top Songs + Albums)
   */
  async getArtistDetails(artistName: string): Promise<ArtistDetails | null> {
    const trimmed = artistName.trim();
    if (!trimmed) return null;

    const cacheKey = `artist_page_${trimmed}`;
    const cached = getCached<ArtistDetails>(cacheKey);
    if (cached) return cached;

    try {
      // Record this artist for future dynamic vibe recommendations
      this.recordArtistVibe(trimmed);

      // Fetch songs and albums concurrently
      const [songs, albums] = await Promise.all([
        this.searchTracks(`${trimmed}`, 1, 30),
        this.searchAlbums(`${trimmed}`, 12),
      ]);

      const primaryArtwork = songs[0]?.artworkUrl || albums[0]?.artworkUrl || '';
      
      const artist: ArtistDetails = {
        id: `artist_${trimmed.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
        name: trimmed,
        artworkUrl: primaryArtwork,
        headerArtwork: primaryArtwork,
        verified: true,
        monthlyListeners: `${(Math.floor(Math.random() * 40) + 45).toFixed(1)}M Monthly Listeners`,
        topSongs: songs,
        albums: albums,
        singles: songs.slice(15, 25),
      };

      setCached(cacheKey, artist, 600);
      return artist;
    } catch (e) {
      console.warn('[Zunio MusicEngine] Artist fetch error:', e);
      return null;
    }
  },

  /**
   * Fetch album details by ID
   */
  async getAlbum(albumId: string): Promise<Album | null> {
    const cacheKey = `album_${albumId}`;
    const cached = getCached<Album>(cacheKey);
    if (cached) return cached;

    try {
      const url = `${API_BASE}?__call=content.getAlbumDetails&albumid=${albumId}&api_version=4&_format=json&_marker=0&ctx=web6dot0`;
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      const data = await res.json();
      if (!data || !data.title) return null;

      const tracks: Track[] = (data.list || []).map(mapRawSong);
      const album: Album = {
        id: data.id || albumId,
        title: sanitizeHtml(data.title),
        artist: sanitizeHtml(data.primary_artists || data.artist || 'Various Artists'),
        year: data.year,
        artworkUrl: (data.image || '').replace(/50x50|150x150/, '500x500'),
        trackCount: tracks.length,
        tracks,
      };

      setCached(cacheKey, album, 600);
      return album;
    } catch (e) {
      console.warn('[Zunio MusicEngine] Album fetch error:', e);
      return null;
    }
  },

  /**
   * Fetch public playlist details
   */
  async getPlaylist(playlistId: string): Promise<Playlist | null> {
    const cacheKey = `playlist_${playlistId}`;
    const cached = getCached<Playlist>(cacheKey);
    if (cached) return cached;

    try {
      const url = `${API_BASE}?__call=playlist.getDetails&listid=${playlistId}&api_version=4&_format=json&_marker=0&ctx=web6dot0`;
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      const data = await res.json();
      if (!data || !data.title) return null;

      const tracks: Track[] = (data.list || []).map(mapRawSong);
      const playlist: Playlist = {
        id: data.id || playlistId,
        name: sanitizeHtml(data.title),
        description: sanitizeHtml(data.subtitle || data.header_desc || ''),
        coverMosaic: [((data.image || '') as string).replace(/50x50|150x150/, '500x500')],
        trackCount: tracks.length,
        isPublic: true,
        createdAt: data.year || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        tracks,
      };

      setCached(cacheKey, playlist, 600);
      return playlist;
    } catch (e) {
      console.warn('[Zunio MusicEngine] Playlist fetch error:', e);
      return null;
    }
  },

  /**
   * Fallback curated catalog
   */
  getFallbackCatalog(): Track[] {
    return [
      {
        id: 'zunio_demo_1',
        title: 'Starboy',
        artist: 'The Weeknd, Daft Punk',
        album: 'Starboy',
        duration: 230,
        artworkUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80',
        directStreamUrl: 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverending_Story.mp3',
        streamUrls: {
          '96k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverending_Story.mp3',
          '160k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverending_Story.mp3',
          '320k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverending_Story.mp3',
        },
        streamSource: 'zunio-cobalt',
      },
      {
        id: 'zunio_demo_2',
        title: 'God\'s Plan',
        artist: 'Drake',
        album: 'Scorpion',
        duration: 198,
        artworkUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500&auto=format&fit=crop&q=80',
        directStreamUrl: 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Sevish_-__nbsp_.mp3',
        streamUrls: {
          '96k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Sevish_-__nbsp_.mp3',
          '160k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Sevish_-__nbsp_.mp3',
          '320k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Sevish_-__nbsp_.mp3',
        },
        streamSource: 'zunio-cobalt',
      },
      {
        id: 'zunio_demo_3',
        title: 'Circles',
        artist: 'Post Malone',
        album: 'Hollywood\'s Bleeding',
        duration: 215,
        artworkUrl: 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=500&auto=format&fit=crop&q=80',
        directStreamUrl: 'https://commondatastorage.googleapis.com/codeskulptor-assets/Epoq-Lepidoptera.ogg',
        streamUrls: {
          '96k': 'https://commondatastorage.googleapis.com/codeskulptor-assets/Epoq-Lepidoptera.ogg',
          '160k': 'https://commondatastorage.googleapis.com/codeskulptor-assets/Epoq-Lepidoptera.ogg',
          '320k': 'https://commondatastorage.googleapis.com/codeskulptor-assets/Epoq-Lepidoptera.ogg',
        },
        streamSource: 'zunio-cobalt',
      },
      {
        id: 'zunio_demo_4',
        title: 'SICKO MODE',
        artist: 'Travis Scott',
        album: 'ASTROWORLD',
        duration: 312,
        artworkUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80',
        directStreamUrl: 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverending_Story.mp3',
        streamUrls: {
          '96k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverending_Story.mp3',
          '160k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverending_Story.mp3',
          '320k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverending_Story.mp3',
        },
        streamSource: 'zunio-cobalt',
      },
      {
        id: 'zunio_demo_5',
        title: 'Lose Yourself',
        artist: 'Eminem',
        album: '8 Mile Soundtrack',
        duration: 326,
        artworkUrl: 'https://images.unsplash.com/photo-1445985543470-41fba5c3144a?w=500&auto=format&fit=crop&q=80',
        directStreamUrl: 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Sevish_-__nbsp_.mp3',
        streamUrls: {
          '96k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Sevish_-__nbsp_.mp3',
          '160k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Sevish_-__nbsp_.mp3',
          '320k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Sevish_-__nbsp_.mp3',
        },
        streamSource: 'zunio-cobalt',
      },
      {
        id: 'zunio_demo_6',
        title: 'hate that i made you love me',
        artist: 'Ariana Grande',
        album: 'eternal sunshine',
        duration: 198,
        artworkUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=500&auto=format&fit=crop&q=80',
        directStreamUrl: 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverending_Story.mp3',
        streamUrls: {
          '96k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverending_Story.mp3',
          '160k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverending_Story.mp3',
          '320k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverending_Story.mp3',
        },
        streamSource: 'zunio-cobalt',
      },
      {
        id: 'zunio_demo_7',
        title: 'BIRDS OF A FEATHER',
        artist: 'Billie Eilish',
        album: 'HIT ME HARD AND SOFT',
        duration: 196,
        artworkUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=500&auto=format&fit=crop&q=80',
        directStreamUrl: 'https://commondatastorage.googleapis.com/codeskulptor-assets/Epoq-Lepidoptera.ogg',
        streamUrls: {
          '96k': 'https://commondatastorage.googleapis.com/codeskulptor-assets/Epoq-Lepidoptera.ogg',
          '160k': 'https://commondatastorage.googleapis.com/codeskulptor-assets/Epoq-Lepidoptera.ogg',
          '320k': 'https://commondatastorage.googleapis.com/codeskulptor-assets/Epoq-Lepidoptera.ogg',
        },
        streamSource: 'zunio-cobalt',
      },
      {
        id: 'zunio_demo_8',
        title: 'Die With A Smile',
        artist: 'Lady Gaga, Bruno Mars',
        album: 'Die With A Smile',
        duration: 251,
        artworkUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=500&auto=format&fit=crop&q=80',
        directStreamUrl: 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Sevish_-__nbsp_.mp3',
        streamUrls: {
          '96k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Sevish_-__nbsp_.mp3',
          '160k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Sevish_-__nbsp_.mp3',
          '320k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Sevish_-__nbsp_.mp3',
        },
        streamSource: 'zunio-cobalt',
      },
      {
        id: 'zunio_demo_9',
        title: 'Not Like Us',
        artist: 'Kendrick Lamar',
        album: 'Not Like Us',
        duration: 274,
        artworkUrl: 'https://images.unsplash.com/photo-1520523839898-507127027584?w=500&auto=format&fit=crop&q=80',
        directStreamUrl: 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverending_Story.mp3',
        streamUrls: {
          '96k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverending_Story.mp3',
          '160k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverending_Story.mp3',
          '320k': 'https://commondatastorage.googleapis.com/codeskulptor-demos/DDR_assets/Kangaroo_MusiQue_-_The_Neverending_Story.mp3',
        },
        streamSource: 'zunio-cobalt',
      },
      {
        id: 'zunio_demo_10',
        title: 'Bohemian Rhapsody',
        artist: 'Queen',
        album: 'A Night at the Opera',
        duration: 354,
        artworkUrl: 'https://images.unsplash.com/photo-1511735111819-9a3f7709049c?w=500&auto=format&fit=crop&q=80',
        directStreamUrl: 'https://commondatastorage.googleapis.com/codeskulptor-assets/Epoq-Lepidoptera.ogg',
        streamUrls: {
          '96k': 'https://commondatastorage.googleapis.com/codeskulptor-assets/Epoq-Lepidoptera.ogg',
          '160k': 'https://commondatastorage.googleapis.com/codeskulptor-assets/Epoq-Lepidoptera.ogg',
          '320k': 'https://commondatastorage.googleapis.com/codeskulptor-assets/Epoq-Lepidoptera.ogg',
        },
        streamSource: 'zunio-cobalt',
      },
    ];
  },
};
