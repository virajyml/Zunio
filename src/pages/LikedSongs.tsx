import React from 'react';
import { Heart, Play, Shuffle, Music } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAudioEngine } from '@/context/AudioEngineContext';
import { TrackRow } from '@/components/TrackRow';
import { formatDuration } from '@/utils/formatters';

interface LikedSongsProps {
  onSelectArtist?: (artistName: string) => void;
}

export const LikedSongs: React.FC<LikedSongsProps> = ({ onSelectArtist }) => {
  const { likedSongs } = useAuth();
  const { playTrack, toggleShuffle } = useAudioEngine();

  const totalDuration = likedSongs.reduce((acc, t) => acc + (t.duration || 0), 0);

  const handlePlayAll = () => {
    if (likedSongs.length > 0) {
      playTrack(likedSongs[0], likedSongs);
    }
  };

  const handleShufflePlay = () => {
    if (likedSongs.length > 0) {
      toggleShuffle();
      const randIdx = Math.floor(Math.random() * likedSongs.length);
      playTrack(likedSongs[randIdx], likedSongs);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center md:items-end gap-6 bg-[#101010] p-6 md:p-8 rounded-3xl border border-[#27272A]">
        <div className="w-40 h-40 md:w-52 md:h-52 rounded-2xl bg-[#0033FF]/15 border border-[#0033FF]/30 flex items-center justify-center shadow-xl shrink-0">
          <Heart className="w-16 h-16 text-[#99FFE4] fill-[#99FFE4]" />
        </div>

        <div className="space-y-3 text-center md:text-left">
          <span className="text-xs font-bold uppercase tracking-wider text-[#99FFE4] font-mono">
            PLAYLIST
          </span>
          <h1 className="text-3xl md:text-5xl font-black text-[#F4F4F5] font-['Plus_Jakarta_Sans']">
            Liked Songs
          </h1>
          <div className="flex items-center justify-center md:justify-start gap-2 text-xs text-[#8F8F99] font-mono">
            <span className="font-semibold text-[#F4F4F5]">Your Personal Collection</span>
            <span>•</span>
            <span>{likedSongs.length} songs</span>
            <span>•</span>
            <span>{formatDuration(totalDuration)}</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      {likedSongs.length > 0 && (
        <div className="flex items-center gap-4 px-2">
          <button
            onClick={handlePlayAll}
            className="flex items-center gap-2 px-6 py-3 rounded-full bg-[#0033FF] hover:bg-[#1A4BFF] text-white font-bold text-sm shadow-[0_0_20px_rgba(0,51,255,0.35)] transition-all active:scale-95"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>Play All</span>
          </button>

          <button
            onClick={handleShufflePlay}
            className="flex items-center gap-2 px-5 py-3 rounded-full bg-[#101010] hover:bg-[#171717] text-[#F4F4F5] font-semibold text-sm border border-[#27272A] transition-all active:scale-95"
          >
            <Shuffle className="w-4 h-4 text-[#99FFE4]" />
            <span>Shuffle</span>
          </button>
        </div>
      )}

      {/* Tracklist Table */}
      {likedSongs.length === 0 ? (
        <div className="py-24 text-center text-[#8F8F99] space-y-3">
          <Music className="w-12 h-12 mx-auto opacity-30" />
          <p className="text-base font-semibold text-[#F4F4F5]">Songs you like will appear here</p>
          <p className="text-xs">Tap the heart icon on any track to save it to your library.</p>
        </div>
      ) : (
        <div className="space-y-1">
          {likedSongs.map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              index={idx}
              playlistContext={likedSongs}
              onSelectArtist={onSelectArtist}
            />
          ))}
        </div>
      )}
    </div>
  );
};
