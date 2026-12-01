import React, { useState, useRef } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Volume1,
  Mic2,
  ListMusic,
  Maximize2,
  Heart,
} from 'lucide-react';
import { useAudioEngine } from '@/context/AudioEngineContext';
import { useAuth } from '@/context/AuthContext';
import { formatDuration } from '@/utils/formatters';
import type { AudioQuality } from '@/types/music';

interface PlayerBarProps {
  onToggleQueue: () => void;
  onToggleLyrics: () => void;
  onToggleFullscreen: () => void;
  isQueueOpen: boolean;
  isLyricsOpen: boolean;
  onSelectArtist?: (artistName: string) => void;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  onToggleQueue,
  onToggleLyrics,
  onToggleFullscreen,
  isQueueOpen,
  isLyricsOpen,
  onSelectArtist,
}) => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    togglePlayPause,
    seek,
    volume,
    setVolume,
    isMuted,
    toggleMute,
    nextTrack,
    prevTrack,
    isShuffled,
    toggleShuffle,
    repeatMode,
    cycleRepeatMode,
    quality,
    setQuality,
  } = useAudioEngine();

  const { likedSongIds, toggleLike } = useAuth();
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPosition, setHoverPosition] = useState<number>(0);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const isLiked = currentTrack ? likedSongIds.has(currentTrack.id) : false;
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  const handleSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressBarRef.current || duration === 0) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seek(pos * duration);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressBarRef.current || duration === 0) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverPosition(e.clientX - rect.left);
    setHoverTime(pos * duration);
  };

  const handleMouseLeave = () => {
    setHoverTime(null);
  };

  const handleArtistClick = (e: React.MouseEvent) => {
    if (onSelectArtist && currentTrack?.artist) {
      e.stopPropagation();
      const primary = currentTrack.artist.split(',')[0].trim();
      onSelectArtist(primary);
    }
  };

  return (
    <footer className="fixed bottom-0 left-0 right-0 h-[84px] bg-[#09090B]/98 border-t border-[#27272A] backdrop-blur-2xl z-40 px-6 flex items-center justify-between select-none">
      {/* LEFT: Track Info */}
      <div className="flex items-center gap-3.5 w-[30%] min-w-0">
        {currentTrack ? (
          <>
            <img
              src={currentTrack.artworkUrl || '/favicon.svg'}
              alt={currentTrack.title}
              className="w-14 h-14 rounded-lg object-cover shadow-md border border-[#27272A] shrink-0"
            />

            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-[#F4F4F5] truncate marquee-hover">
                <span className="marquee-content">{currentTrack.title}</span>
              </div>
              <div
                onClick={handleArtistClick}
                className="text-xs text-[#8F8F99] hover:text-[#99FFE4] hover:underline cursor-pointer truncate mt-0.5"
                title={`View ${currentTrack.artist}'s songs`}
              >
                {currentTrack.artist}
              </div>
            </div>

            <button
              onClick={() => toggleLike(currentTrack)}
              className="p-2 text-[#8F8F99] hover:text-rose-500 transition-colors shrink-0"
              title={isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
            >
              <Heart
                className={`w-5 h-5 transition-transform active:scale-125 ${
                  isLiked ? 'fill-rose-500 text-rose-500' : 'hover:scale-110'
                }`}
              />
            </button>
          </>
        ) : (
          <div className="flex items-center gap-3 text-xs text-[#8F8F99]">
            <div className="w-14 h-14 rounded-lg bg-[#101010] border border-[#27272A] flex items-center justify-center">
              <span className="w-2 h-2 rounded-full bg-[#0033FF] animate-ping" />
            </div>
            <span>Select a track to start streaming</span>
          </div>
        )}
      </div>

      {/* CENTER: Controls & Scrubber */}
      <div className="flex flex-col items-center w-[40%] max-w-xl">
        <div className="flex items-center gap-5 mb-1.5">
          {/* Shuffle */}
          <button
            onClick={toggleShuffle}
            title={isShuffled ? 'Shuffle Enabled' : 'Shuffle Disabled'}
            className={`p-1.5 rounded-lg transition-colors ${
              isShuffled ? 'text-[#99FFE4]' : 'text-[#8F8F99] hover:text-[#F4F4F5]'
            }`}
          >
            <Shuffle className="w-4 h-4" />
          </button>

          {/* Previous */}
          <button
            onClick={prevTrack}
            disabled={!currentTrack}
            title="Previous (or restart if >3s)"
            className="p-1.5 text-zinc-300 hover:text-white disabled:opacity-30 transition-colors"
          >
            <SkipBack className="w-5 h-5 fill-current" />
          </button>

          {/* Play/Pause Button in Electric Cobalt Blue */}
          <button
            onClick={togglePlayPause}
            disabled={!currentTrack}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            className="w-10 h-10 rounded-full bg-[#0033FF] hover:bg-[#1A4BFF] active:scale-95 text-white flex items-center justify-center shadow-[0_0_20px_rgba(0,51,255,0.4)] transition-all disabled:opacity-30"
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-white stroke-white" />
            ) : (
              <Play className="w-5 h-5 fill-white stroke-white ml-0.5" />
            )}
          </button>

          {/* Next */}
          <button
            onClick={nextTrack}
            disabled={!currentTrack}
            title="Next Track (Shift+N)"
            className="p-1.5 text-zinc-300 hover:text-white disabled:opacity-30 transition-colors"
          >
            <SkipForward className="w-5 h-5 fill-current" />
          </button>

          {/* Repeat */}
          <button
            onClick={cycleRepeatMode}
            title={`Repeat: ${repeatMode.toUpperCase()}`}
            className={`p-1.5 rounded-lg transition-colors ${
              repeatMode !== 'off' ? 'text-[#99FFE4]' : 'text-[#8F8F99] hover:text-[#F4F4F5]'
            }`}
          >
            {repeatMode === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
          </button>
        </div>

        {/* Progress Timeline */}
        <div className="w-full flex items-center gap-3">
          <span className="text-[11px] tabular-nums font-mono text-[#8F8F99] w-10 text-right">
            {formatDuration(currentTime)}
          </span>

          <div
            ref={progressBarRef}
            onClick={handleSeekClick}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="relative flex-1 h-1.5 bg-[#27272A] hover:h-2 rounded-full cursor-pointer group transition-all"
          >
            {hoverTime !== null && (
              <div
                style={{ left: `${hoverPosition}px` }}
                className="absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded bg-[#171717] border border-[#27272A] text-[10px] tabular-nums font-mono text-[#F4F4F5] pointer-events-none shadow-lg z-50"
              >
                {formatDuration(hoverTime)}
              </div>
            )}

            <div
              style={{ width: `${progressPercent}%` }}
              className="h-full bg-[#0033FF] rounded-full relative"
            >
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-[#99FFE4] rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>

          <span className="text-[11px] tabular-nums font-mono text-[#8F8F99] w-10">
            {formatDuration(duration)}
          </span>
        </div>
      </div>

      {/* RIGHT: Actions */}
      <div className="flex items-center justify-end gap-3.5 w-[30%]">
        {/* Synced Lyrics Toggle */}
        <button
          onClick={onToggleLyrics}
          title="Synced Lyrics"
          className={`p-2 rounded-lg transition-colors ${
            isLyricsOpen ? 'text-[#99FFE4] bg-[#101010]' : 'text-[#8F8F99] hover:text-[#F4F4F5]'
          }`}
        >
          <Mic2 className="w-4 h-4" />
        </button>

        {/* Queue Toggle */}
        <button
          onClick={onToggleQueue}
          title="Up Next Queue"
          className={`p-2 rounded-lg transition-colors ${
            isQueueOpen ? 'text-[#99FFE4] bg-[#101010]' : 'text-[#8F8F99] hover:text-[#F4F4F5]'
          }`}
        >
          <ListMusic className="w-4 h-4" />
        </button>

        {/* Audio Quality Badge */}
        <div className="relative">
          <button
            onClick={() => setShowQualityMenu((prev) => !prev)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#101010] hover:bg-[#171717] border border-[#27272A] text-[11px] font-mono font-bold text-[#99FFE4] transition-colors"
            title="Audio Quality Stream Selector"
          >
            <span>{quality === '320k' ? '320k' : quality === '160k' ? '160k' : '96k'}</span>
          </button>

          {showQualityMenu && (
            <div className="absolute bottom-full right-0 mb-2 w-36 bg-[#171717] border border-[#27272A] rounded-xl p-1.5 shadow-2xl z-50 text-xs">
              {(['320k', '160k', '96k'] as AudioQuality[]).map((q) => (
                <button
                  key={q}
                  onClick={() => {
                    setQuality(q);
                    setShowQualityMenu(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors font-mono ${
                    quality === q ? 'bg-[#0033FF]/20 text-[#99FFE4] font-semibold' : 'text-[#8F8F99] hover:bg-[#202020]'
                  }`}
                >
                  <span>{q === '320k' ? '320 kbps HQ' : q === '160k' ? '160 kbps' : '96 kbps'}</span>
                  {quality === q && <span className="w-1.5 h-1.5 rounded-full bg-[#99FFE4]" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Volume */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleMute}
            className="text-[#8F8F99] hover:text-[#F4F4F5] transition-colors"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : volume < 0.5 ? (
              <Volume1 className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={isMuted ? 0 : volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="w-20 h-1 bg-[#27272A] rounded-full appearance-none accent-[#0033FF] cursor-pointer"
          />
        </div>

        {/* Fullscreen */}
        <button
          onClick={onToggleFullscreen}
          title="Fullscreen Stage View"
          className="p-2 text-[#8F8F99] hover:text-[#F4F4F5] transition-colors"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    </footer>
  );
};
