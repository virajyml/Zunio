import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  Shuffle,
  Trash2,
  ListMusic,
  Clock3,
  Search,
  X,
  Check,
  Plus,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAudioEngine } from '@/context/AudioEngineContext';
import { musicEngine } from '@/services/musicEngine';
import { TrackRow } from '@/components/TrackRow';
import { useToast } from '@/components/Toast';
import { formatDuration } from '@/utils/formatters';
import type { Track } from '@/types/music';

interface PlaylistDetailProps {
  playlistId: string;
  onNavigateBack?: () => void;
  onSelectArtist?: (artistName: string) => void;
}

export const PlaylistDetail: React.FC<PlaylistDetailProps> = ({
  playlistId,
  onNavigateBack,
  onSelectArtist,
}) => {
  const { user, playlists, deletePlaylist, addTrackToPlaylist, removeTrackFromPlaylist } = useAuth();
  const { playTrack, togglePlayPause, currentTrack, isPlaying, toggleShuffle } = useAudioEngine();
  const { showToast } = useToast();

  // Inline Spotify-style "Let's find something for your playlist" search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [searching, setSearching] = useState(false);

  const playlist = playlists.find((p) => p.id === playlistId);
  const tracks = playlist?.tracks || [];
  const trackIdsInPlaylist = new Set(tracks.map((t) => t.id));

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await musicEngine.searchTracks(trimmed, 1, 12);
        setSearchResults(res);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  if (!playlist) {
    return (
      <div className="p-8 text-center text-[#8F8F99] py-24 space-y-3">
        <ListMusic className="w-12 h-12 mx-auto opacity-30" />
        <p className="text-base text-[#F4F4F5]">Playlist not found</p>
        <button
          onClick={onNavigateBack}
          className="text-xs text-white hover:underline"
        >
          Back to Library
        </button>
      </div>
    );
  }

  const totalDuration = tracks.reduce((acc, t) => acc + (t.duration || 0), 0);
  const totalMinutes = Math.floor(totalDuration / 60);

  // Build 2x2 mosaic covers from unique track artworks if available
  const mosaicCovers = Array.from(
    new Set(tracks.map((t) => t.artworkUrl).filter(Boolean))
  ).slice(0, 4) as string[];
  const heroArtwork = mosaicCovers[0] || playlist.coverMosaic?.[0] || '';

  const isPlaylistPlaying =
    isPlaying && currentTrack && tracks.some((t) => t.id === currentTrack.id);

  const handlePlayAll = () => {
    if (tracks.length === 0) return;
    if (isPlaylistPlaying) {
      togglePlayPause();
    } else {
      playTrack(tracks[0], tracks);
    }
  };

  const handleShuffle = () => {
    if (tracks.length > 0) {
      toggleShuffle();
      const rand = Math.floor(Math.random() * tracks.length);
      playTrack(tracks[rand], tracks);
    }
  };

  const handleDelete = async () => {
    if (confirm(`Delete playlist "${playlist.name}"?`)) {
      await deletePlaylist(playlist.id);
      showToast(`Deleted "${playlist.name}"`, 'info');
      if (onNavigateBack) onNavigateBack();
    }
  };

  const handleAddTrack = async (track: Track) => {
    await addTrackToPlaylist(playlist.id, track);
    showToast(`Added "${track.title}" to ${playlist.name}`, 'success');
  };

  const handleRemoveTrack = async (track: Track) => {
    await removeTrackFromPlaylist(playlist.id, track.id);
    showToast(`Removed "${track.title}"`, 'info');
  };

  return (
    <div className="min-h-full pb-16 animate-in fade-in duration-200">
      {/* 1. SPOTIFY-STYLE GRADIENT HERO HEADER */}
      <div className="relative px-6 md:px-8 pt-10 pb-8 overflow-hidden">
        {/* Ambient color backdrop from playlist cover */}
        {heroArtwork ? (
          <div
            className="absolute inset-0 opacity-40 filter blur-[90px] saturate-150 scale-125 pointer-events-none"
            style={{
              backgroundImage: `url(${heroArtwork})`,
              backgroundPosition: 'center',
              backgroundSize: 'cover',
            }}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-b from-[#27272A]/50 to-[#09090B] pointer-events-none" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-[#09090B]/60 to-[#09090B] pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto flex flex-col md:flex-row items-center md:items-end gap-6 md:gap-8">
          {/* Cover Art / 2x2 Mosaic */}
          <div className="w-44 h-44 md:w-56 md:h-56 rounded-lg bg-[#18181B] shadow-[0_16px_48px_rgba(0,0,0,0.65)] overflow-hidden shrink-0 flex items-center justify-center">
            {mosaicCovers.length >= 4 ? (
              <div className="grid grid-cols-2 grid-rows-2 w-full h-full">
                {mosaicCovers.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt={`${playlist.name} cover ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                ))}
              </div>
            ) : heroArtwork ? (
              <img
                src={heroArtwork}
                alt={playlist.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <ListMusic className="w-16 h-16 text-[#52525B]" />
            )}
          </div>

          {/* Playlist Info */}
          <div className="space-y-2.5 text-center md:text-left flex-1 min-w-0">
            <span className="text-xs font-semibold text-white/90">
              Playlist
            </span>
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tight truncate font-['Plus_Jakarta_Sans']">
              {playlist.name}
            </h1>
            {playlist.description && (
              <p className="text-sm text-white/70 line-clamp-2">{playlist.description}</p>
            )}
            <div className="flex items-center justify-center md:justify-start gap-1.5 text-xs sm:text-sm text-white/80 pt-1">
              <span className="font-bold text-white">
                {user?.displayName || 'Guest Listener'}
              </span>
              <span className="text-white/50">•</span>
              <span className="text-white/70">
                {tracks.length} {tracks.length === 1 ? 'song' : 'songs'}
                {tracks.length > 0 && (
                  <>
                    {totalMinutes >= 1 ? `, ${totalMinutes} min` : `, ${totalDuration} sec`}
                  </>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. ACTION BAR & TRACKS */}
      <div className="max-w-7xl mx-auto px-6 md:px-8 space-y-6">
        {/* Action Controls (Play, Shuffle, Delete — NO Share) */}
        <div className="flex items-center justify-between py-2">
          <div className="flex items-center gap-5">
            <button
              onClick={handlePlayAll}
              disabled={tracks.length === 0}
              className="w-14 h-14 rounded-full bg-white hover:bg-zinc-200 hover:scale-105 active:scale-95 text-black flex items-center justify-center shadow-xl transition-all disabled:opacity-30 disabled:hover:scale-100"
              title={isPlaylistPlaying ? 'Pause' : 'Play'}
            >
              {isPlaylistPlaying ? (
                <Pause className="w-6 h-6 fill-black" />
              ) : (
                <Play className="w-6 h-6 fill-black ml-0.5" />
              )}
            </button>

            <button
              onClick={handleShuffle}
              disabled={tracks.length === 0}
              className="p-2 text-[#8F8F99] hover:text-white transition-colors disabled:opacity-30"
              title="Shuffle play"
            >
              <Shuffle className="w-6 h-6" />
            </button>
          </div>

          <button
            onClick={handleDelete}
            title="Delete Playlist"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-[#8F8F99] hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">Delete playlist</span>
          </button>
        </div>

        {/* Spotify Tracklist Table */}
        {tracks.length > 0 && (
          <div>
            {/* Table Column Headers */}
            <div className="flex items-center justify-between px-3 pb-2 mb-2 border-b border-white/10 text-xs font-medium text-[#8F8F99] select-none">
              <div className="flex items-center gap-3.5 flex-1 min-w-0">
                <span className="w-6 text-center">#</span>
                <span>Title</span>
              </div>
              <div className="hidden md:block w-1/3 pr-4">Album</div>
              <div className="flex items-center justify-end gap-3 w-24">
                <Clock3 className="w-4 h-4 mr-7" />
              </div>
            </div>

            <div className="space-y-0.5">
              {tracks.map((track, idx) => (
                <TrackRow
                  key={`${track.id}_${idx}`}
                  track={track}
                  index={idx}
                  playlistContext={tracks}
                  onSelectArtist={onSelectArtist}
                  onRemoveFromPlaylist={() => handleRemoveTrack(track)}
                />
              ))}
            </div>
          </div>
        )}

        {/* 3. SPOTIFY-STYLE "Let's find something for your playlist" INLINE SEARCH */}
        <div className="pt-8 mt-8 border-t border-white/10 space-y-5">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight font-['Plus_Jakarta_Sans']">
              Let's find something for your playlist
            </h2>
          </div>

          <div className="relative max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8F8F99] pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for songs or artists"
              className="w-full pl-10 pr-9 py-2.5 rounded-lg bg-[#18181B] border border-transparent focus:border-[#3F3F46] text-sm text-white placeholder-[#8F8F99] focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8F8F99] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Inline Search Results with Add Button */}
          {searching ? (
            <div className="py-8 flex items-center gap-3 text-xs text-[#8F8F99]">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Searching songs...</span>
            </div>
          ) : searchResults.length > 0 ? (
            <div className="space-y-1 max-w-4xl">
              {searchResults.map((track) => {
                const alreadyAdded = trackIdsInPlaylist.has(track.id);
                return (
                  <div
                    key={track.id}
                    onClick={() => playTrack(track, searchResults)}
                    className="group flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1 pr-4">
                      <img
                        src={track.artworkUrl || '/favicon.svg'}
                        alt={track.title}
                        className="w-10 h-10 rounded object-cover shrink-0 bg-[#18181B]"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">
                          {track.title}
                        </div>
                        <div className="text-xs text-[#8F8F99] truncate">
                          {track.artist}
                        </div>
                      </div>
                    </div>

                    <div className="hidden sm:block text-xs text-[#8F8F99] truncate w-1/4 pr-4">
                      {track.album}
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (alreadyAdded) {
                          handleRemoveTrack(track);
                        } else {
                          handleAddTrack(track);
                        }
                      }}
                      className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                        alreadyAdded
                          ? 'bg-white/10 text-[#99FFE4] hover:bg-rose-500/20 hover:text-rose-300'
                          : 'border border-zinc-600 hover:border-white text-white hover:scale-105 active:scale-95'
                      }`}
                    >
                      {alreadyAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : searchQuery.trim() ? (
            <p className="text-xs text-[#8F8F99] py-4">
              No songs found for "{searchQuery}".
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
};
