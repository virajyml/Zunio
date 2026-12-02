import React, { useState } from 'react';
import { Play, Pause, Heart, MoreHorizontal, Plus, ListPlus, Volume2, Trash2 } from 'lucide-react';
import type { Track } from '@/types/music';
import { useAudioEngine } from '@/context/AudioEngineContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from './Toast';
import { formatDuration } from '@/utils/formatters';

interface TrackRowProps {
  track: Track;
  index: number;
  playlistContext?: Track[];
  onSelectArtist?: (artistName: string) => void;
  onSelectAlbum?: (albumId: string) => void;
  onRemoveFromPlaylist?: () => void;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  track,
  index,
  playlistContext,
  onSelectArtist,
  onSelectAlbum,
  onRemoveFromPlaylist,
}) => {
  const { currentTrack, isPlaying, playTrack, togglePlayPause, addToQueue } = useAudioEngine();
  const { likedSongIds, toggleLike, playlists, addTrackToPlaylist } = useAuth();
  const { showToast } = useToast();
  const [showMenu, setShowMenu] = useState(false);

  const isCurrent = currentTrack?.id === track.id;
  const isLiked = likedSongIds.has(track.id);

  const handleRowClick = () => {
    if (isCurrent) {
      togglePlayPause();
    } else {
      playTrack(track, playlistContext);
    }
  };

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleLike(track);
    showToast(isLiked ? 'Removed from Liked Songs' : 'Saved to Liked Songs', 'info');
  };

  const handleAddToQueue = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToQueue(track);
    setShowMenu(false);
    showToast(`Added "${track.title}" to queue`, 'success');
  };

  const handleAddToPlaylist = (e: React.MouseEvent, playlistId: string, plName: string) => {
    e.stopPropagation();
    addTrackToPlaylist(playlistId, track);
    setShowMenu(false);
    showToast(`Added to "${plName}"`, 'success');
  };

  const handleArtistClick = (e: React.MouseEvent) => {
    if (onSelectArtist && track.artist) {
      e.stopPropagation();
      const primaryArtist = track.artist.split(',')[0].trim();
      onSelectArtist(primaryArtist);
    }
  };

  return (
    <div
      onClick={handleRowClick}
      className={`group relative flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors ${
        isCurrent
          ? 'bg-white/10'
          : 'hover:bg-white/5'
      }`}
    >
      {/* Index / Volume Icon & Artwork & Title */}
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        <div className="w-6 flex items-center justify-center shrink-0">
          {isCurrent && isPlaying ? (
            <Volume2 className="w-4 h-4 text-[#99FFE4]" />
          ) : (
            <>
              <span
                className={`text-xs tabular-nums font-mono group-hover:hidden ${
                  isCurrent ? 'text-[#99FFE4] font-bold' : 'text-[#8F8F99]'
                }`}
              >
                {index + 1}
              </span>
              {isCurrent ? (
                <Play className="w-3.5 h-3.5 hidden group-hover:block fill-[#99FFE4] text-[#99FFE4]" />
              ) : (
                <Play className="w-3.5 h-3.5 hidden group-hover:block fill-[#F4F4F5] text-[#F4F4F5]" />
              )}
            </>
          )}
        </div>

        {/* Thumbnail Artwork */}
        <img
          src={track.artworkUrl || '/favicon.svg'}
          alt={track.title}
          className="w-10 h-10 rounded-lg object-cover shrink-0 border border-[#27272A]"
        />

        {/* Title and Clickable Artist */}
        <div className="min-w-0 flex-1 pr-4">
          <div
            className={`text-sm font-semibold truncate ${
              isCurrent ? 'text-[#99FFE4]' : 'text-[#F4F4F5] group-hover:text-white'
            }`}
          >
            {track.title}
          </div>
          <div
            onClick={handleArtistClick}
            className={`text-xs text-[#8F8F99] truncate mt-0.5 hover:text-[#99FFE4] hover:underline cursor-pointer`}
            title={`View ${track.artist}'s discography`}
          >
            {track.artist}
          </div>
        </div>
      </div>

      {/* Album name (clickable when albumId is available) */}
      <div
        onClick={(e) => {
          if (onSelectAlbum && track.albumId) {
            e.stopPropagation();
            onSelectAlbum(track.albumId);
          }
        }}
        className={`hidden md:block w-1/3 min-w-0 text-xs text-[#8F8F99] truncate pr-4 ${
          onSelectAlbum && track.albumId ? 'hover:text-white hover:underline cursor-pointer' : ''
        }`}
      >
        {track.album}
      </div>

      {/* Actions: Like, Duration, Options */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={handleLike}
          className={`p-1.5 transition-colors ${
            isLiked
              ? 'text-[#99FFE4]'
              : 'text-[#8F8F99] opacity-0 group-hover:opacity-100 hover:text-white'
          }`}
          title={isLiked ? 'Unlike' : 'Like'}
        >
          <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
        </button>

        <span className="text-xs tabular-nums font-mono text-[#8F8F99] w-10 text-right">
          {formatDuration(track.duration)}
        </span>

        {/* Dropdown Menu (always visible on mobile touchscreens, hover-revealed on desktop) */}
        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu((prev) => !prev);
            }}
            className="p-1.5 text-[#8F8F99] hover:text-[#F4F4F5] opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
            title="Add to Queue or Playlist"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {showMenu && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-full mt-1 w-52 bg-[#17171A] border border-[#27272A] rounded-xl p-1.5 shadow-2xl z-50 text-xs animate-in fade-in duration-150"
            >
              <button
                onClick={handleAddToQueue}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#F4F4F5] hover:bg-white/10 text-left"
              >
                <ListPlus className="w-3.5 h-3.5 text-[#99FFE4]" />
                <span>Add to Queue</span>
              </button>

              {onRemoveFromPlaylist && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowMenu(false);
                    onRemoveFromPlaylist();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#8F8F99] hover:text-white hover:bg-white/10 text-left"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove from this playlist</span>
                </button>
              )}

              {playlists.length > 0 && (
                <>
                  <div className="px-3 py-1 text-[10px] uppercase font-bold text-[#8F8F99] tracking-wider">
                    Add to Playlist
                  </div>
                  {playlists.map((pl) => (
                    <button
                      key={pl.id}
                      onClick={(e) => handleAddToPlaylist(e, pl.id, pl.name)}
                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-[#F4F4F5] hover:bg-[#202020] text-left truncate"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#8F8F99]" />
                      <span className="truncate">{pl.name}</span>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
