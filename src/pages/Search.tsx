import React, { useState, useEffect, useRef } from 'react';
import { Search as SearchIcon, X, Play, Music, Disc3, Clock } from 'lucide-react';
import { musicEngine } from '@/services/musicEngine';
import { TrackRow } from '@/components/TrackRow';
import { useAudioEngine } from '@/context/AudioEngineContext';
import { storage } from '@/utils/storage';
import type { Track } from '@/types/music';

interface SearchProps {
  initialQuery?: string;
  onSelectArtist?: (artistName: string) => void;
}

interface BrowseCategory {
  id: string;
  name: string;
  query: string;
  color: string;
  gradient: string;
}

const BROWSE_CATEGORIES: BrowseCategory[] = [
  { id: 'top-hits', name: "Today's Top Hits", query: 'Top Hits 2026', color: '#E11D48', gradient: 'from-[#BE123C] to-[#E11D48]' },
  { id: 'hip-hop', name: 'Hip-Hop & Rap', query: 'Hip Hop Rap Hits', color: '#D97706', gradient: 'from-[#B45309] to-[#D97706]' },
  { id: 'pop', name: 'Pop Essentials', query: 'Pop Global Hits', color: '#2563EB', gradient: 'from-[#1D4ED8] to-[#2563EB]' },
  { id: 'rb-soul', name: 'R&B / Soul', query: 'R&B Soul Hits', color: '#7C3AED', gradient: 'from-[#6D28D9] to-[#7C3AED]' },
  { id: 'rock', name: 'Rock & Alt', query: 'Rock Alternative Classics', color: '#DC2626', gradient: 'from-[#B91C1C] to-[#DC2626]' },
  { id: 'electronic', name: 'Electronic & Dance', query: 'EDM Dance Club', color: '#0D9488', gradient: 'from-[#0F766E] to-[#0D9488]' },
  { id: 'indie', name: 'Indie & Bedroom Pop', query: 'Indie Bedroom Pop', color: '#059669', gradient: 'from-[#047857] to-[#059669]' },
  { id: 'late-night', name: 'Late Night Drive', query: 'Late Night Drive Vibes', color: '#1E40AF', gradient: 'from-[#1E3A8A] to-[#1E40AF]' },
  { id: 'chill-lofi', name: 'Chill & Lo-Fi', query: 'Lofi Chill Beats', color: '#6D28D9', gradient: 'from-[#5B21B6] to-[#6D28D9]' },
  { id: 'workout', name: 'Workout & Energy', query: 'Workout Gym Hype', color: '#EA580C', gradient: 'from-[#C2410C] to-[#EA580C]' },
  { id: 'focus', name: 'Focus & Study', query: 'Deep Focus Acoustic', color: '#0891B2', gradient: 'from-[#0E7490] to-[#0891B2]' },
  { id: 'metal', name: 'Metal & Heavy', query: 'Metal Heavy Rock', color: '#374151', gradient: 'from-[#1F2937] to-[#374151]' },
  { id: 'ambient', name: 'Ambient & Sleep', query: 'Ambient Calm Sleep', color: '#0284C7', gradient: 'from-[#0369A1] to-[#0284C7]' },
  { id: 'party', name: 'Party Starters', query: 'Party Anthems', color: '#DB2777', gradient: 'from-[#BE185D] to-[#DB2777]' },
  { id: 'acoustic', name: 'Acoustic & Folk', query: 'Acoustic Folk Live', color: '#C026D3', gradient: 'from-[#A21CAF] to-[#C026D3]' },
  { id: 'classics', name: '80s & 90s Classics', query: '80s 90s Greatest Hits', color: '#4338CA', gradient: 'from-[#3730A3] to-[#4338CA]' },
];

const POPULAR_ARTISTS = [
  { name: 'The Weeknd', image: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80' },
  { name: 'Ariana Grande', image: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=300&auto=format&fit=crop&q=80' },
  { name: 'Drake', image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80' },
  { name: 'Kendrick Lamar', image: 'https://images.unsplash.com/photo-1520523839898-507127027584?w=300&auto=format&fit=crop&q=80' },
  { name: 'Billie Eilish', image: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=300&auto=format&fit=crop&q=80' },
  { name: 'Travis Scott', image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&auto=format&fit=crop&q=80' },
  { name: 'Post Malone', image: 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=300&auto=format&fit=crop&q=80' },
  { name: 'Eminem', image: 'https://images.unsplash.com/photo-1445985543470-41fba5c3144a?w=300&auto=format&fit=crop&q=80' },
];

export const Search: React.FC<SearchProps> = ({ initialQuery = '', onSelectArtist }) => {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<Track[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'songs' | 'albums' | 'artists'>('all');
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    storage.get<string[]>('recent_searches', [])
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const { playTrack } = useAudioEngine();

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
    }
    inputRef.current?.focus();
  }, [initialQuery]);

  // Save to recent searches (only on deliberate commit, not partial keystrokes)
  const recordSearch = (term: string) => {
    const trimmed = term.trim();
    if (!trimmed || trimmed.length < 2) return;
    setRecentSearches((prev) => {
      const lower = trimmed.toLowerCase();
      const filtered = prev.filter(
        (s) => s.toLowerCase() !== lower && !lower.startsWith(s.toLowerCase())
      );
      const updated = [trimmed, ...filtered].slice(0, 6);
      storage.set('recent_searches', updated);
      return updated;
    });
  };

  const removeRecentSearch = (term: string) => {
    setRecentSearches((prev) => {
      const updated = prev.filter((s) => s !== term);
      storage.set('recent_searches', updated);
      return updated;
    });
  };

  const clearRecentSearches = () => {
    storage.set('recent_searches', []);
    setRecentSearches([]);
  };

  // Debounced search (250ms)
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setSuggestions([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        let tracks = await musicEngine.searchTracks(trimmed, 1, 25);
        // If compilation duplicates collapsed results to just a few tracks, enrich with more songs by the top artist
        if (tracks.length > 0 && tracks.length < 6) {
          const primaryArtist = tracks[0].artist.split(',')[0].trim();
          if (primaryArtist && primaryArtist.toLowerCase() !== 'unknown artist') {
            const artistTracks = await musicEngine.searchTracks(primaryArtist, 1, 12);
            const seen = new Set(
              tracks.map((t) => `${t.title.toLowerCase().replace(/\(.*?\)|\[.*?\]/g, '').trim()}::${t.artist.split(',')[0].trim().toLowerCase()}`)
            );
            for (const at of artistTracks) {
              const key = `${at.title.toLowerCase().replace(/\(.*?\)|\[.*?\]/g, '').trim()}::${at.artist.split(',')[0].trim().toLowerCase()}`;
              if (!seen.has(key)) {
                seen.add(key);
                tracks.push(at);
              }
            }
          }
        }
        setResults(tracks);
        setSuggestions([]);
      } catch (e) {
        console.warn('Search error:', e);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const topResult = results[0];

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-200">
      {/* Search Input Bar (Refined & Minimalist) */}
      <div className="relative max-w-2xl">
        <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8F8F99] pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && query.trim()) {
              recordSearch(query);
            }
          }}
          placeholder="What do you want to listen to?"
          className="w-full pl-12 pr-12 py-3.5 rounded-xl bg-[#121214] border border-[#27272A] text-[#F4F4F5] placeholder-[#8F8F99] focus:outline-none focus:border-[#52525B] focus:bg-[#16161A] text-sm md:text-base shadow-sm transition-all"
        />
        {query ? (
          <button
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-[#8F8F99] hover:text-[#F4F4F5] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <span className="hidden sm:inline absolute right-4 top-1/2 -translate-y-1/2 text-[10px] text-[#8F8F99] border border-[#27272A] rounded px-1.5 py-0.5 font-mono">
            /
          </span>
        )}
      </div>

      {/* Filter Category Pills (When query is active) */}
      {query.trim() && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {(['all', 'songs', 'albums', 'artists'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
                filter === cat
                  ? 'bg-white text-black'
                  : 'bg-[#18181C] text-[#F4F4F5] hover:bg-[#222228]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* SEARCH RESULTS VIEW */}
      {loading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-7 h-7 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : results.length > 0 ? (
        <div className="space-y-8">
          {/* Spotify-style Top Result + Songs Grid */}
          {topResult && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Top Result */}
              <div className="lg:col-span-5 flex flex-col">
                <h2 className="text-xl font-bold tracking-tight text-white mb-3 font-['Plus_Jakarta_Sans']">
                  Top result
                </h2>
                <div
                  onClick={() => playTrack(topResult, results)}
                  className="group relative flex-1 p-5 rounded-xl bg-[#16161A] hover:bg-[#1F1F25] cursor-pointer transition-colors flex flex-col justify-between min-h-[210px]"
                >
                  <div>
                    <div className="w-24 h-24 rounded-lg overflow-hidden shadow-lg bg-[#101010] mb-4">
                      <img
                        src={topResult.artworkUrl || '/favicon.svg'}
                        alt={topResult.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-extrabold text-white truncate tracking-tight font-['Plus_Jakarta_Sans']">
                      {topResult.title}
                    </h3>
                    <div className="flex items-center gap-2 mt-1.5 text-sm">
                      <span className="text-[#8F8F99]">Song</span>
                      <span className="text-[#8F8F99]">•</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onSelectArtist) {
                            onSelectArtist(topResult.artist.split(',')[0].trim());
                          }
                        }}
                        className="text-white font-semibold hover:underline truncate"
                      >
                        {topResult.artist}
                      </button>
                    </div>
                  </div>

                  {/* Floating Play Button on Hover */}
                  <div className="absolute right-5 bottom-5 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
                    <div className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-transform">
                      <Play className="w-5 h-5 fill-black ml-0.5" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Songs */}
              <div className="lg:col-span-7 flex flex-col">
                <h2 className="text-xl font-bold tracking-tight text-white mb-3 font-['Plus_Jakarta_Sans']">
                  Songs
                </h2>
                <div className="space-y-1">
                  {results.slice(0, 5).map((track, idx) => (
                    <TrackRow
                      key={track.id}
                      track={track}
                      index={idx}
                      playlistContext={results}
                      onSelectArtist={onSelectArtist}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Remaining Track Rows */}
          {results.length > 5 && (
            <div className="pt-4 space-y-2">
              <h2 className="text-lg font-bold tracking-tight text-white px-2 font-['Plus_Jakarta_Sans']">
                More results
              </h2>
              <div className="space-y-1">
                {results.slice(5).map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={idx + 5}
                    playlistContext={results}
                    onSelectArtist={onSelectArtist}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      ) : query.trim() ? (
        <div className="py-24 text-center text-[#8F8F99] space-y-2">
          <Music className="w-10 h-10 mx-auto opacity-30" />
          <p className="text-base font-semibold text-[#F4F4F5]">No matching records found</p>
          <p className="text-xs">Try searching by artist name, track title, or album.</p>
        </div>
      ) : (
        /* INITIAL EXPLORATION STATE (When search input is empty) */
        <div className="space-y-10 animate-in fade-in duration-300">
          {/* Recent Searches (Clean removable chips, only saved on deliberate search) */}
          {recentSearches.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold tracking-tight text-[#F4F4F5] font-['Plus_Jakarta_Sans']">
                  Recent searches
                </h2>
                <button
                  onClick={clearRecentSearches}
                  className="text-xs font-semibold text-[#8F8F99] hover:text-[#F4F4F5] transition-colors"
                >
                  Clear all
                </button>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {recentSearches.map((term) => (
                  <div
                    key={term}
                    className="group flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-lg bg-[#16161A] hover:bg-[#1E1E24] text-xs font-medium text-[#F4F4F5] transition-colors"
                  >
                    <button
                      onClick={() => setQuery(term)}
                      className="flex items-center gap-2 text-left"
                    >
                      <Clock className="w-3.5 h-3.5 text-[#8F8F99]" />
                      <span>{term}</span>
                    </button>
                    <button
                      onClick={() => removeRecentSearch(term)}
                      className="p-0.5 rounded text-[#8F8F99] hover:text-white transition-colors"
                      title="Remove"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Popular Artists (Circular Spotify-style Artist Cards) */}
          <div className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-[#F4F4F5] font-['Plus_Jakarta_Sans']">
              Popular artists
            </h2>
            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-none">
              {POPULAR_ARTISTS.map((artist) => (
                <div
                  key={artist.name}
                  onClick={() => {
                    recordSearch(artist.name);
                    if (onSelectArtist) {
                      onSelectArtist(artist.name);
                    } else {
                      setQuery(artist.name);
                    }
                  }}
                  className="group w-36 sm:w-40 shrink-0 p-3 rounded-lg bg-[#121214] hover:bg-[#18181C] cursor-pointer transition-colors flex flex-col items-center text-center"
                >
                  <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden bg-[#181818] shadow-md mb-3">
                    <img
                      src={artist.image}
                      alt={artist.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="text-sm font-semibold text-[#F4F4F5] truncate w-full group-hover:underline">
                    {artist.name}
                  </div>
                  <div className="text-xs text-[#8F8F99] mt-0.5">Artist</div>
                </div>
              ))}
            </div>
          </div>

          {/* Browse All (16 Curated Vibrant Exploration Cards) */}
          <div className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-[#F4F4F5] font-['Plus_Jakarta_Sans']">
              Browse All
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {BROWSE_CATEGORIES.map((cat) => (
                <div
                  key={cat.id}
                  onClick={() => setQuery(cat.query)}
                  style={{ backgroundColor: cat.color }}
                  className="group relative h-28 rounded-xl overflow-hidden p-4 cursor-pointer shadow-md transition-all duration-200 hover:brightness-110 active:brightness-95 flex items-end justify-start"
                >
                  {/* Subtle Gradient & Texture */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${cat.gradient} opacity-90`} />
                  <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

                  {/* Category Title */}
                  <span className="relative z-10 text-base md:text-lg font-bold text-white tracking-tight drop-shadow-sm">
                    {cat.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
