import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  Shuffle,
  BadgeCheck,
  Disc,
  Music,
  Heart,
  ChevronDown,
  ChevronUp,
  Clock3,
} from 'lucide-react';
import { musicEngine } from '@/services/musicEngine';
import { useAudioEngine } from '@/context/AudioEngineContext';
import { useAuth } from '@/context/AuthContext';
import { formatDuration } from '@/utils/formatters';
import type { ArtistDetails, Album, Track } from '@/types/music';

interface ArtistDetailProps {
  artistName: string;
  onSelectAlbum?: (albumId: string) => void;
  onSelectArtist?: (artistName: string) => void;
  onNavigateBack?: () => void;
}

// Curated similar artists map for deep exploration
const SIMILAR_ARTISTS_MAP: Record<string, { name: string; avatar: string }[]> = {
  'the weeknd': [
    { name: 'Drake', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&auto=format&fit=crop&q=80' },
    { name: 'Travis Scott', avatar: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=200&auto=format&fit=crop&q=80' },
    { name: 'Post Malone', avatar: 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=200&auto=format&fit=crop&q=80' },
    { name: 'Kendrick Lamar', avatar: 'https://images.unsplash.com/photo-1520523839898-507127027584?w=200&auto=format&fit=crop&q=80' },
    { name: 'Billie Eilish', avatar: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=200&auto=format&fit=crop&q=80' },
  ],
  'drake': [
    { name: 'Travis Scott', avatar: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=200&auto=format&fit=crop&q=80' },
    { name: 'The Weeknd', avatar: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200&auto=format&fit=crop&q=80' },
    { name: 'Kendrick Lamar', avatar: 'https://images.unsplash.com/photo-1520523839898-507127027584?w=200&auto=format&fit=crop&q=80' },
    { name: 'Post Malone', avatar: 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=200&auto=format&fit=crop&q=80' },
    { name: 'Eminem', avatar: 'https://images.unsplash.com/photo-1445985543470-41fba5c3144a?w=200&auto=format&fit=crop&q=80' },
  ],
  'travis scott': [
    { name: 'Drake', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&auto=format&fit=crop&q=80' },
    { name: 'Kendrick Lamar', avatar: 'https://images.unsplash.com/photo-1520523839898-507127027584?w=200&auto=format&fit=crop&q=80' },
    { name: 'The Weeknd', avatar: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200&auto=format&fit=crop&q=80' },
    { name: 'Post Malone', avatar: 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=200&auto=format&fit=crop&q=80' },
  ],
};

const DEFAULT_SIMILAR = [
  { name: 'The Weeknd', avatar: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200&auto=format&fit=crop&q=80' },
  { name: 'Travis Scott', avatar: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=200&auto=format&fit=crop&q=80' },
  { name: 'Drake', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&auto=format&fit=crop&q=80' },
  { name: 'Kendrick Lamar', avatar: 'https://images.unsplash.com/photo-1520523839898-507127027584?w=200&auto=format&fit=crop&q=80' },
  { name: 'Billie Eilish', avatar: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=200&auto=format&fit=crop&q=80' },
];

export const ArtistDetail: React.FC<ArtistDetailProps> = ({
  artistName,
  onSelectAlbum,
  onSelectArtist,
}) => {
  const [artist, setArtist] = useState<ArtistDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAllTracks, setShowAllTracks] = useState(false);
  const [discographyTab, setDiscographyTab] = useState<'all' | 'albums' | 'singles'>('all');
  const [isFollowing, setIsFollowing] = useState(false);
  const { playTrack, togglePlayPause, currentTrack, isPlaying, toggleShuffle } = useAudioEngine();
  const { likedSongIds, toggleLike } = useAuth();

  useEffect(() => {
    let isCancelled = false;
    setLoading(true);

    musicEngine
      .getArtistDetails(artistName)
      .then((data) => {
        if (!isCancelled) {
          setArtist(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.warn('Artist load failed:', err);
        if (!isCancelled) setLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [artistName]);

  const isCurrentArtistPlaying =
    isPlaying &&
    currentTrack &&
    currentTrack.artist.toLowerCase().includes(artistName.toLowerCase());

  const handlePlayArtist = () => {
    if (!artist || artist.topSongs.length === 0) return;
    if (isCurrentArtistPlaying) {
      togglePlayPause();
    } else {
      playTrack(artist.topSongs[0], artist.topSongs);
    }
  };

  const handleShuffle = () => {
    if (artist && artist.topSongs.length > 0) {
      toggleShuffle();
      const rand = Math.floor(Math.random() * artist.topSongs.length);
      playTrack(artist.topSongs[rand], artist.topSongs);
    }
  };

  if (loading) {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in">
        <div className="h-80 rounded-2xl bg-[#121214] animate-shimmer" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-14 rounded-xl bg-[#121214] animate-shimmer" />
          ))}
        </div>
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="py-28 text-center text-[#8F8F99] space-y-2">
        <Music className="w-12 h-12 mx-auto opacity-30" />
        <p className="text-base text-[#F4F4F5]">Artist discography unavailable</p>
      </div>
    );
  }

  const cleanNameLower = artist.name.toLowerCase().trim();
  const similarList = SIMILAR_ARTISTS_MAP[cleanNameLower] || DEFAULT_SIMILAR.filter((a) => a.name.toLowerCase() !== cleanNameLower);
  const visibleSongs = showAllTracks ? artist.topSongs.slice(0, 10) : artist.topSongs.slice(0, 5);

  return (
    <div className="space-y-8 animate-in fade-in duration-200 pb-16">
      {/* 1. WIDESCREEN CINEMATIC ARTIST HERO (Spotify / Apple Music Style) */}
      <div className="relative h-72 sm:h-80 md:h-96 w-full overflow-hidden bg-[#09090B]">
        {/* Full-width photo background */}
        {artist.artworkUrl && (
          <img
            src={artist.artworkUrl}
            alt={artist.name}
            className="w-full h-full object-cover object-top opacity-60"
          />
        )}

        {/* Cinematic gradient fade from dark obsidian to transparent */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/60 to-transparent pointer-events-none" />

        {/* Bottom Hero Information */}
        <div className="absolute bottom-6 left-6 md:bottom-8 md:left-8 z-10 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <BadgeCheck className="w-5 h-5 text-[#0033FF] fill-[#0033FF]" />
            <span className="drop-shadow-sm font-['Plus_Jakarta_Sans']">Verified Artist</span>
          </div>

          <h1 className="text-4xl sm:text-6xl md:text-7xl font-black text-white tracking-tight drop-shadow-md font-['Plus_Jakarta_Sans']">
            {artist.name}
          </h1>

          <p className="text-xs md:text-sm text-zinc-300 font-mono drop-shadow-sm">
            {artist.monthlyListeners || '84.2M Monthly Listeners'}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 md:px-8 space-y-10">
        {/* 2. ACTION ROW */}
        <div className="flex items-center gap-4">
          {/* Giant Circular Play Button */}
          <button
            onClick={handlePlayArtist}
            disabled={artist.topSongs.length === 0}
            className="w-14 h-14 rounded-full bg-[#0033FF] hover:bg-[#1A4BFF] text-white flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-all disabled:opacity-40"
            title="Play Artist"
          >
            {isCurrentArtistPlaying ? (
              <Pause className="w-6 h-6 fill-white" />
            ) : (
              <Play className="w-6 h-6 fill-white ml-0.5" />
            )}
          </button>

          {/* Follow Button */}
          <button
            onClick={() => setIsFollowing((v) => !v)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${
              isFollowing
                ? 'bg-white text-black'
                : 'border border-zinc-600 hover:border-white text-white hover:bg-white/5'
            }`}
          >
            {isFollowing ? 'Following' : 'Follow'}
          </button>

          {/* Shuffle Button */}
          <button
            onClick={handleShuffle}
            className="p-2.5 rounded-full text-[#8F8F99] hover:text-white transition-colors"
            title="Shuffle Artist"
          >
            <Shuffle className="w-5 h-5" />
          </button>
        </div>

        {/* 3. POPULAR TRACKS (Spotify Numbered Track Table) */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-[#F4F4F5] font-['Plus_Jakarta_Sans']">
            Popular
          </h2>

          <div className="space-y-1">
            {visibleSongs.map((track, idx) => {
              const isCurrent = currentTrack?.id === track.id;
              const isTrackPlaying = isCurrent && isPlaying;
              const liked = likedSongIds.has(track.id);

              return (
                <div
                  key={track.id}
                  onClick={() => playTrack(track, artist.topSongs)}
                  className={`group flex items-center justify-between px-4 py-2.5 rounded-lg transition-colors cursor-pointer ${
                    isCurrent ? 'bg-[#18181C]' : 'hover:bg-[#121214]'
                  }`}
                >
                  {/* Left: # Index + Artwork + Title */}
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="w-5 text-center shrink-0">
                      <span className={`text-sm font-mono ${isCurrent ? 'text-[#99FFE4] font-bold' : 'text-[#8F8F99] group-hover:hidden'}`}>
                        {idx + 1}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isCurrent) togglePlayPause();
                          else playTrack(track, artist.topSongs);
                        }}
                        className="hidden group-hover:inline-block text-white"
                      >
                        {isTrackPlaying ? (
                          <Pause className="w-4 h-4 fill-white" />
                        ) : (
                          <Play className="w-4 h-4 fill-white" />
                        )}
                      </button>
                    </div>

                    <div className="w-10 h-10 rounded-md overflow-hidden bg-[#181818] shrink-0 shadow-sm">
                      <img
                        src={track.artworkUrl || '/favicon.svg'}
                        alt={track.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 pr-4">
                      <div className={`text-sm font-semibold truncate ${isCurrent ? 'text-[#99FFE4]' : 'text-[#F4F4F5]'}`}>
                        {track.title}
                      </div>
                      <div className="text-xs text-[#8F8F99] truncate">
                        {track.artist}
                      </div>
                    </div>
                  </div>

                  {/* Middle: Album Name (Desktop) */}
                  <div className="hidden md:block text-xs text-[#8F8F99] truncate w-1/3">
                    {track.album}
                  </div>

                  {/* Right: Like Heart + Duration */}
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLike(track);
                      }}
                      className={`p-1.5 transition-colors ${
                        liked
                          ? 'text-rose-500 fill-rose-500'
                          : 'text-[#8F8F99] opacity-0 group-hover:opacity-100 hover:text-white'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${liked ? 'fill-rose-500' : ''}`} />
                    </button>
                    <span className="text-xs text-[#8F8F99] font-mono tabular-nums w-10 text-right">
                      {formatDuration(track.duration)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* See More Toggle */}
          {artist.topSongs.length > 5 && (
            <button
              onClick={() => setShowAllTracks((v) => !v)}
              className="text-xs font-bold text-[#8F8F99] hover:text-white transition-colors pt-2 px-4 flex items-center gap-1"
            >
              <span>{showAllTracks ? 'Show less' : 'See more'}</span>
              {showAllTracks ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
        </section>

        {/* 4. DISCOGRAPHY (Albums Grid) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight text-[#F4F4F5] font-['Plus_Jakarta_Sans']">
              Discography
            </h2>
            <div className="flex items-center gap-2">
              {(['all', 'albums', 'singles'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setDiscographyTab(tab)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold capitalize transition-all ${
                    discographyTab === tab
                      ? 'bg-white text-black'
                      : 'bg-[#121214] text-[#8F8F99] hover:text-white'
                  }`}
                >
                  {tab === 'all' ? 'All Releases' : tab}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {artist.albums.length === 0 ? (
              <div className="col-span-full py-12 text-center text-xs text-[#8F8F99]">
                No official albums listed. Explore top tracks above.
              </div>
            ) : (
              artist.albums.map((album) => (
                <div
                  key={album.id}
                  onClick={() => onSelectAlbum && onSelectAlbum(album.id)}
                  className="group p-3 rounded-lg bg-[#121214] hover:bg-[#18181C] border border-transparent hover:border-[#27272A]/50 cursor-pointer transition-all flex flex-col"
                >
                  <div className="relative aspect-square rounded-md overflow-hidden bg-[#181818] mb-2.5 shadow-md">
                    <img
                      src={album.artworkUrl || '/favicon.svg'}
                      alt={album.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute left-2.5 bottom-2.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center shadow-xl">
                        <Play className="w-3.5 h-3.5 fill-black ml-0.5" />
                      </div>
                    </div>
                  </div>

                  <h4 className="text-sm font-semibold text-[#F4F4F5] truncate hover:underline">
                    {album.title}
                  </h4>
                  <p className="text-xs text-[#8F8F99] font-mono mt-0.5">
                    {album.year || 'Release'} • Album
                  </p>
                </div>
              ))
            )}
          </div>
        </section>

        {/* 5. FANS ALSO LIKE (Similar Artists) */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-[#F4F4F5] font-['Plus_Jakarta_Sans']">
            Fans Also Like
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {similarList.map((sim, i) => (
              <div
                key={i}
                onClick={() => onSelectArtist && onSelectArtist(sim.name)}
                className="group p-4 rounded-xl bg-[#121214] hover:bg-[#18181C] border border-transparent hover:border-[#27272A]/50 cursor-pointer transition-all flex flex-col items-center text-center"
              >
                <div className="w-28 h-28 md:w-32 md:h-32 rounded-full overflow-hidden bg-[#181818] mb-3 shadow-md">
                  <img
                    src={sim.avatar}
                    alt={sim.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <h4 className="text-sm font-bold text-[#F4F4F5] truncate w-full hover:underline">
                  {sim.name}
                </h4>
                <p className="text-xs text-[#8F8F99] mt-0.5">
                  Artist
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
