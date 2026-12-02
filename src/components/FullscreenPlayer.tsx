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
  const [showMobileLyrics, setShowMobileLyrics] = useState(false);
  const activeLineRef = useRef<HTMLParagraphElement | null>(null);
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
    <div className="fixed inset-0 z-[60] bg-[#09090B] flex flex-col justify-between overflow-hidden select-none animate-in fade-in duration-300">
      {/* Dynamic Song-Matched Living Mesh Backdrop (Apple Music style) */}
      {currentTrack.artworkUrl && (
        <>
          <div
            className="absolute inset-0 opacity-85 filter blur-[90px] saturate-150 pointer-events-none transition-all duration-1000 animate-float-slow"
            style={{
              backgroundImage: `url(${currentTrack.artworkUrl})`,
              backgroundPosition: 'center',
              backgroundSize: 'cover',
            }}
          />
          <div
            className="absolute -inset-24 opacity-55 filter blur-[130px] saturate-200 pointer-events-none transition-all duration-1000 animate-float-slow-reverse"
            style={{
              backgroundImage: `url(${currentTrack.artworkUrl})`,
              backgroundPosition: 'bottom right',
              backgroundSize: 'cover',
            }}
          />
        </>
      )}
      {/* Balanced dark scrim so text & lyrics always stay crisp and high-contrast */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/40 to-black/80 pointer-events-none" />

      {/* Top Bar */}
      <div className="relative z-10 px-6 md:px-8 pt-5 pb-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium text-white/70 bg-white/10">
            {quality.toUpperCase()}
          </span>
          <span className="text-xs text-[#8F8F99] font-medium truncate max-w-[160px] sm:max-w-none">
            Now Playing
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Mobile Lyrics Toggle */}
          <button
            onClick={() => setShowMobileLyrics((v) => !v)}
            className={`md:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              showMobileLyrics
                ? 'bg-white text-black'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Mic2 className="w-3.5 h-3.5" />
            <span>Lyrics</span>
          </button>

          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Exit Fullscreen (Esc)"
          >
            <Minimize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stage Center */}
      <div className="relative z-10 flex-1 max-w-6xl mx-auto w-full px-6 md:px-8 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-12 items-center min-h-0 py-2 md:py-6">
        {/* Left: Artwork & Metadata (Apple Music play/pause artwork elevation) */}
        <div className={`${showMobileLyrics ? 'hidden md:flex' : 'flex'} flex-col items-center md:items-start text-left w-full`}>
          <div
            className={`relative max-w-[280px] sm:max-w-[340px] md:max-w-[380px] w-full aspect-square rounded-2xl overflow-hidden border border-white/10 mb-5 transition-all duration-500 ease-out ${
              isPlaying
                ? 'scale-100 shadow-[0_30px_80px_rgba(0,0,0,0.75)]'
                : 'scale-[0.93] opacity-90 shadow-[0_14px_35px_rgba(0,0,0,0.55)]'
            }`}
          >
            <img
              src={currentTrack.artworkUrl || '/favicon.svg'}
              alt={currentTrack.title}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex items-center justify-between w-full max-w-[300px] sm:max-w-[340px] md:max-w-[380px]">
            <div className="min-w-0 pr-4">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white truncate font-['Plus_Jakarta_Sans']">
                {currentTrack.title}
              </h1>
              <p
                onClick={handleArtistClick}
                className="text-sm sm:text-base text-white/65 hover:text-white hover:underline cursor-pointer truncate mt-0.5"
                title={`View ${currentTrack.artist}'s discography`}
              >
                {currentTrack.artist} — {currentTrack.album}
              </p>
            </div>
            <button
              onClick={() => toggleLike(currentTrack)}
              className="p-2 text-white/70 hover:text-[#99FFE4] transition-colors shrink-0"
            >
              <Heart
                className={`w-6 h-6 ${
                  isLiked ? 'fill-[#99FFE4] text-[#99FFE4]' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* Right: Synced Lyrics (Spotify/Apple Music expressive style with top/bottom fade mask) */}
        <div
          className={`${
            showMobileLyrics ? 'flex' : 'hidden md:flex'
          } h-full max-h-[60vh] md:max-h-[480px] overflow-y-auto py-8 pr-2 md:pr-4 space-y-5 scrollbar-none flex-col justify-start [mask-image:linear-gradient(to_bottom,transparent,black_10%,black_85%,transparent)]`}
        >
          {lyricsData?.synced ? (
            lyricsData.lines.map((line, idx) => {
              const isActive = idx === activeLyricIndex;
              const isPast = activeLyricIndex !== -1 && idx < activeLyricIndex;
              return (
                <p
                  key={idx}
                  ref={isActive ? activeLineRef : null}
                  onClick={() => seek(line.timeMs / 1000)}
                  className={`cursor-pointer transition-all duration-500 ease-out font-['Plus_Jakarta_Sans'] font-extrabold tracking-tight leading-snug origin-left ${
                    isActive
                      ? 'text-white text-2xl sm:text-3xl md:text-4xl opacity-100 scale-[1.03] blur-none'
                      : isPast
                      ? 'text-white/30 blur-[0.7px] hover:blur-none hover:text-white/80 text-lg sm:text-xl md:text-2xl'
                      : 'text-white/50 blur-[0.5px] hover:blur-none hover:text-white/90 text-lg sm:text-xl md:text-2xl'
                  }`}
                >
                  {line.text}
                </p>
              );
            })
          ) : lyricsData?.plainText ? (
            <div className="text-white/75 text-lg md:text-xl font-bold whitespace-pre-line leading-relaxed font-['Plus_Jakarta_Sans']">
              {lyricsData.plainText}
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-white/50 text-sm">
              <Mic2 className="w-6 h-6 mr-2.5 opacity-40" />
              <span>No lyrics available for this track</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="relative z-10 max-w-4xl mx-auto w-full px-6 md:px-8 pb-8 pt-2 shrink-0">
        <div className="flex items-center gap-3 mb-5">
          <span className="text-xs font-mono tabular-nums text-white/60 w-10 text-right">
            {formatDuration(currentTime)}
          </span>
          <div
            ref={progressBarRef}
            onClick={handleSeek}
            className="flex-1 py-2 cursor-pointer group"
          >
            <div className="w-full h-1.5 bg-white/20 rounded-full">
              <div
                style={{ width: `${progressPercent}%` }}
                className="h-1.5 bg-white rounded-full"
              />
            </div>
          </div>
          <span className="text-xs font-mono tabular-nums text-white/60 w-10">
            {formatDuration(duration)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <button
            onClick={toggleShuffle}
            className={`p-2 transition-colors ${
              isShuffled ? 'text-[#99FFE4]' : 'text-white/60 hover:text-white'
            }`}
          >
            <Shuffle className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-7 sm:gap-8">
            <button
              onClick={prevTrack}
              className="p-2 text-white/80 hover:text-white transition-transform active:scale-95"
            >
              <SkipBack className="w-7 h-7 fill-current" />
            </button>

            <button
              onClick={togglePlayPause}
              className="w-14 h-14 rounded-full bg-white hover:bg-zinc-200 active:scale-95 text-black flex items-center justify-center shadow-xl transition-all"
            >
              {isPlaying ? (
                <Pause className="w-6 h-6 fill-black" />
              ) : (
                <Play className="w-6 h-6 fill-black ml-0.5" />
              )}
            </button>

            <button
              onClick={nextTrack}
              className="p-2 text-white/80 hover:text-white transition-transform active:scale-95"
            >
              <SkipForward className="w-7 h-7 fill-current" />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={cycleRepeatMode}
              className={`p-2 transition-colors ${
                repeatMode !== 'off' ? 'text-[#99FFE4]' : 'text-white/60 hover:text-white'
              }`}
            >
              {repeatMode === 'one' ? <Repeat1 className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
            </button>

            <div className="hidden sm:flex items-center gap-2">
              <button onClick={toggleMute} className="text-white/60 hover:text-white">
                {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="w-24 h-1 bg-white/20 rounded-full appearance-none accent-white cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
