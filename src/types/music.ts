export type AudioQuality = '96k' | '160k' | '320k';
export type RepeatMode = 'off' | 'all' | 'one';
export type PlaybackState = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export interface StreamUrls {
  '96k': string;
  '160k': string;
  '320k': string;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  artistId?: string;
  album: string;
  albumId?: string;
  duration: number; // in seconds
  artworkUrl: string;
  streamUrls?: StreamUrls;
  directStreamUrl?: string;
  streamSource?: string;
  addedAt?: string;
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  year?: string | number;
  artworkUrl: string;
  trackCount: number;
  tracks?: Track[];
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  coverMosaic?: string[];
  trackCount: number;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  tracks?: Track[];
}

export interface HistoryEntry {
  id: string;
  track: Track;
  playedAt: string;
}

export interface SyncedLyricLine {
  timeMs: number;
  text: string;
}

export interface LyricsData {
  synced: boolean;
  lines: SyncedLyricLine[];
  plainText: string;
}

export interface Shelf {
  id: string;
  title: string;
  subtitle?: string;
  items: (Track | Album | Playlist)[];
  type: 'track' | 'album' | 'playlist';
  badge?: string;
}

export interface ArtistDetails {
  id: string;
  name: string;
  artworkUrl: string;
  headerArtwork?: string;
  verified: boolean;
  monthlyListeners?: string;
  topSongs: Track[];
  albums: Album[];
  singles: Track[];
}
