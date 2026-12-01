import React from 'react';
import { Play, Shuffle, Trash2, Share2, ListMusic } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAudioEngine } from '@/context/AudioEngineContext';
import { TrackRow } from '@/components/TrackRow';
import { useToast } from '@/components/Toast';
import { formatDuration } from '@/utils/formatters';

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
  const { playlists, deletePlaylist } = useAuth();
  const { playTrack, toggleShuffle } = useAudioEngine();
  const { showToast } = useToast();

  const playlist = playlists.find((p) => p.id === playlistId);
  const tracks = playlist?.tracks || [];

  if (!playlist) {
    return (
      <div className="p-8 text-center text-[#8F8F99] py-24 space-y-3">
        <ListMusic className="w-12 h-12 mx-auto opacity-30" />
        <p className="text-base text-[#F4F4F5]">Playlist not found</p>
        <button
          onClick={onNavigateBack}
          className="text-xs text-[#99FFE4] hover:underline"
        >
          Back to Library
        </button>
      </div>
    );
  }

  const totalDuration = tracks.reduce((acc, t) => acc + (t.duration || 0), 0);

  const handlePlayAll = () => {
    if (tracks.length > 0) {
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

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.origin + `/playlist/${playlist.id}`);
    showToast('Shareable playlist link copied to clipboard', 'success');
  };

  const handleDelete = async () => {
    if (confirm(`Delete playlist "${playlist.name}"?`)) {
      await deletePlaylist(playlist.id);
      showToast(`Playlist "${playlist.name}" deleted`, 'info');
      if (onNavigateBack) onNavigateBack();
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center md:items-end gap-6 bg-[#101010] p-6 md:p-8 rounded-3xl border border-[#27272A]">
        <div className="w-40 h-40 md:w-52 md:h-52 rounded-2xl bg-[#171717] border border-[#27272A] flex items-center justify-center shadow-2xl overflow-hidden shrink-0">
          {playlist.coverMosaic && playlist.coverMosaic.length > 0 ? (
            <img
              src={playlist.coverMosaic[0]}
              alt={playlist.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <ListMusic className="w-16 h-16 text-[#8F8F99]" />
          )}
        </div>

        <div className="space-y-3 text-center md:text-left flex-1">
          <span className="text-xs font-bold uppercase tracking-wider text-[#99FFE4] font-mono">
            CUSTOM PLAYLIST
          </span>
          <h1 className="text-3xl md:text-5xl font-black text-[#F4F4F5] font-['Plus_Jakarta_Sans']">
            {playlist.name}
          </h1>
          {playlist.description && (
            <p className="text-xs md:text-sm text-[#8F8F99]">{playlist.description}</p>
          )}
          <div className="flex items-center justify-center md:justify-start gap-2 text-xs text-[#8F8F99] font-mono">
            <span>{tracks.length} tracks</span>
            <span>•</span>
            <span>{formatDuration(totalDuration)}</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-4">
          <button
            onClick={handlePlayAll}
            disabled={tracks.length === 0}
            className="flex items-center gap-2 px-6 py-3 rounded-full bg-[#0033FF] hover:bg-[#1A4BFF] text-white font-bold text-sm shadow-[0_0_20px_rgba(0,51,255,0.35)] transition-all active:scale-95 disabled:opacity-40"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>Play All</span>
          </button>

          <button
            onClick={handleShuffle}
            disabled={tracks.length === 0}
            className="flex items-center gap-2 px-5 py-3 rounded-full bg-[#101010] hover:bg-[#171717] text-[#F4F4F5] font-semibold text-sm border border-[#27272A] transition-all active:scale-95 disabled:opacity-40"
          >
            <Shuffle className="w-4 h-4 text-[#99FFE4]" />
            <span>Shuffle</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleShare}
            title="Copy Share Link"
            className="p-2.5 rounded-full bg-[#101010] hover:bg-[#171717] text-[#8F8F99] hover:text-[#F4F4F5] border border-[#27272A] transition-colors"
          >
            <Share2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleDelete}
            title="Delete Playlist"
            className="p-2.5 rounded-full bg-[#101010] hover:bg-rose-500/10 text-[#8F8F99] hover:text-rose-400 border border-[#27272A] transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tracks Table */}
      {tracks.length === 0 ? (
        <div className="py-20 text-center text-[#8F8F99] space-y-2">
          <ListMusic className="w-10 h-10 mx-auto opacity-30" />
          <p className="text-sm font-semibold text-[#F4F4F5]">This playlist is empty</p>
          <p className="text-xs">Search for tracks and tap "Add to Playlist" to build it.</p>
        </div>
      ) : (
        <div className="space-y-1">
          {tracks.map((track, idx) => (
            <TrackRow
              key={`${track.id}_${idx}`}
              track={track}
              index={idx}
              playlistContext={tracks}
              onSelectArtist={onSelectArtist}
            />
          ))}
        </div>
      )}
    </div>
  );
};
