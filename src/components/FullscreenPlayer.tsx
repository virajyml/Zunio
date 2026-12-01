import React, { useEffect, useRef, useState } from 'react';
import {
  Minimize2,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Heart,
  Mic2,
} from 'lucide-react';
import { useAudioEngine } from '@/context/AudioEngineContext';
import { useAuth } from '@/context/AuthContext';
import { lyricsService } from '@/services/lyricsService';
import { formatDuration } from '@/utils/formatters';
import type { LyricsData } from '@/types/music';

interface FullscreenPlayerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectArtist?: (artistName: string) => void;
}

export const FullscreenPlayer: React.FC<FullscreenPlayerProps> = ({
  isOpen,
  onClose,
  onSelectArtist,
}) => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    togglePlayPause,
    seek,
    nextTrack,
    prevTrack,
    isShuffled,
    toggleShuffle,
    repeatMode,
    cycleRepeatMode,
    volume,
    setVolume,
    isMuted,
    toggleMute,
    quality,
  } = useAudioEngine();

  const { likedSongIds, toggleLike } = useAuth();
  const [lyricsData, setLyricsData] = useState<LyricsData | null>(null);
  const activeLineRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const isLiked = currentTrack ? likedSongIds.has(currentTrack.id) : false;
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!currentTrack || !isOpen) return;
    lyricsService
      .getLyrics(currentTrack.title, currentTrack.artist, currentTrack.duration)
      .then(setLyricsData)
      .catch(() => setLyricsData(null));
  }, [currentTrack?.id, isOpen]);

  useEffect(() => {
    if (activeLineRef.current) {
      activeLineRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [currentTime]);

  if (!isOpen || !currentTrack) return null;

  const currentMs = currentTime * 1000;
  let activeLyricIndex = -1;
  if (lyricsData?.synced && lyricsData.lines.length > 0) {
    for (let i = 0; i < lyricsData.lines.length; i++) {
      if (lyricsData.lines[i].timeMs <= currentMs) {
        activeLyricIndex = i;
      } else {
        break;
      }
    }
  }

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressBarRef.current || duration === 0) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seek(pos * duration);
  };

  const handleArtistClick = () => {
    if (onSelectArtist && currentTrack.artist) {
      onClose();
      onSelectArtist(currentTrack.artist.split(',')[0].trim());
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#09090B] flex flex-col justify-between overflow-hidden select-none animate-in fade-in duration-300">
      {/* Subtle dynamic ambient canvas */}
      <div
        className="absolute inset-0 opacity-20 filter blur-[100px] scale-125 pointer-events-none transition-all duration-1000"
        style={{
          backgroundImage: `url(${currentTrack.artworkUrl})`,
          backgroundPosition: 'center',
          backgroundSize: 'cover',
        }}
      />
      <div className="absolute inset-0 bg-[#09090B]/80 pointer-events-none" />

      {/* Top Bar */}
      <div className="relative z-10 px-8 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-1 rounded-full bg-[#101010] border border-[#27272A] text-xs font-mono font-semibold text-[#99FFE4]">
            {quality.toUpperCase()} HQ
          </span>
          <span className="text-xs text-[#8F8F99] font-mono">Zunio Fullscreen Stage</span>
        </div>

        <button
          onClick={onClose}
          className="p-2.5 rounded-full bg-[#101010] hover:bg-[#171717] border border-[#27272A] text-[#8F8F99] hover:text-[#F4F4F5] transition-all"
          title="Exit Fullscreen (Esc)"
        >
          <Minimize2 className="w-5 h-5" />
        </button>
      </div>

      {/* Stage Center */}
      <div className="relative z-10 flex-1 max-w-6xl mx-auto w-full px-8 grid grid-cols-1 md:grid-cols-2 gap-12 items-center min-h-0 py-6">
        {/* Left: Artwork & Metadata */}
        <div className="flex flex-col items-center md:items-start text-center md:text-left">
          <div className="relative group max-w-[380px] w-full aspect-square rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.8)] border border-[#27272A] mb-6">
            <img
              src={currentTrack.artworkUrl || '/favicon.svg'}
              alt={currentTrack.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
          </div>

          <div className="flex items-center justify-between w-full max-w-[380px]">
            <div className="min-w-0 pr-4">
              <h1 className="text-2xl md:text-3xl font-extrabold text-[#F4F4F5] truncate font-['Plus_Jakarta_Sans']">
                {currentTrack.title}
              </h1>
              <p
                onClick={handleArtistClick}
                className="text-base text-[#8F8F99] hover:text-[#99FFE4] hover:underline cursor-pointer truncate mt-1"
                title={`View ${currentTrack.artist}'s discography`}
              >
                {currentTrack.artist} — {currentTrack.album}
              </p>
            </div>
            <button
              onClick={() => toggleLike(currentTrack)}
              className="p-3 text-[#8F8F99] hover:text-rose-500 transition-colors shrink-0"
            >
              <Heart
                className={`w-7 h-7 ${
                  isLiked ? 'fill-rose-500 text-rose-500' : 'hover:scale-110'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Right: Synced Lyrics */}
        <div className="h-full max-h-[460px] overflow-y-auto pr-4 space-y-6 scrollbar-none flex flex-col justify-start">
          {lyricsData?.synced ? (
            lyricsData.lines.map((line, idx) => {
              const isActive = idx === activeLyricIndex;
              return (
                <p
                  key={idx}
                  ref={isActive ? activeLineRef : null}
                  onClick={() => seek(line.timeMs / 1000)}
                  className={`cursor-pointer transition-all duration-300 font-bold leading-tight ${
                    isActive
                      ? 'text-[#F4F4F5] text-3xl md:text-4xl scale-100 opacity-100'
                      : 'text-[#8F8F99] hover:text-[#F4F4F5] text-xl md:text-2xl opacity-40 hover:opacity-80'
                  }`}
                >
                  {line.text}
                </p>
              );
            })
          ) : lyricsData?.plainText ? (
            <div className="text-[#8F8F99] text-xl whitespace-pre-line leading-relaxed">
              {lyricsData.plainText}
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-[#8F8F99] text-sm">
              <Mic2 className="w-8 h-8 mr-3 opacity-30" />
              <span>Acoustic playback (No lyrics provided)</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="relative z-10 max-w-4xl mx-auto w-full px-8 pb-10">
        <div className="flex items-center gap-4 mb-6">
          <span className="text-xs font-mono text-[#8F8F99] w-12 text-right">
            {formatDuration(currentTime)}
          </span>
          <div
            ref={progressBarRef}
            onClick={handleSeek}
            className="flex-1 h-2 bg-[#27272A] hover:h-2.5 rounded-full cursor-pointer relative group transition-all"
          >
            <div
              style={{ width: `${progressPercent}%` }}
              className="h-full bg-[#0033FF] rounded-full"
            />
          </div>
          <span className="text-xs font-mono text-[#8F8F99] w-12">
            {formatDuration(duration)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <button
            onClick={toggleShuffle}
            className={`p-2 transition-colors ${
              isShuffled ? 'text-[#99FFE4]' : 'text-[#8F8F99] hover:text-[#F4F4F5]'
            }`}
          >
            <Shuffle className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-8">
            <button
              onClick={prevTrack}
              className="p-3 text-zinc-300 hover:text-white transition-transform active:scale-95"
            >
              <SkipBack className="w-8 h-8 fill-current" />
            </button>

            <button
              onClick={togglePlayPause}
              className="w-16 h-16 rounded-full bg-[#0033FF] hover:bg-[#1A4BFF] active:scale-95 text-white flex items-center justify-center shadow-[0_0_35px_rgba(0,51,255,0.4)] transition-all"
            >
              {isPlaying ? (
                <Pause className="w-8 h-8 fill-white stroke-white" />
              ) : (
                <Play className="w-8 h-8 fill-white stroke-white ml-1" />
              )}
            </button>

            <button
              onClick={nextTrack}
              className="p-3 text-zinc-300 hover:text-white transition-transform active:scale-95"
            >
              <SkipForward className="w-8 h-8 fill-current" />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={cycleRepeatMode}
              className={`p-2 transition-colors ${
                repeatMode !== 'off' ? 'text-[#99FFE4]' : 'text-[#8F8F99] hover:text-[#F4F4F5]'
              }`}
            >
              {repeatMode === 'one' ? <Repeat1 className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
            </button>

            <div className="hidden sm:flex items-center gap-2">
              <button onClick={toggleMute} className="text-[#8F8F99] hover:text-[#F4F4F5]">
                {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="w-24 h-1.5 bg-[#27272A] rounded-full appearance-none accent-[#0033FF]"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
