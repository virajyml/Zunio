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
  AlignLeft,
  ListMusic,
  ListPlus,
  Plus,
  Check,
  X,
} from 'lucide-react';
import { WorkflowIcon, type WorkflowIconHandle } from '@/components/WorkflowIcon';
import { useAudioEngine } from '@/context/AudioEngineContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { lyricsService } from '@/services/lyricsService';
import { formatDuration } from '@/utils/formatters';
import type { LyricsData } from '@/types/music';

interface FullscreenPlayerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectArtist?: (artistName: string) => void;
  onOpenQueue?: () => void;
}

// Vibrant fallback palette if image CORS blocks canvas sampling
const VIBRANT_PALETTE = [
  '#0033FF',
  '#99FFE4',
  '#EC4899',
  '#8B5CF6',
  '#F59E0B',
  '#06B6D4',
  '#10B981',
];

function getFallbackGlowColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return VIBRANT_PALETTE[Math.abs(hash) % VIBRANT_PALETTE.length];
}

export const FullscreenPlayer: React.FC<FullscreenPlayerProps> = ({
  isOpen,
  onClose,
  onSelectArtist,
  onOpenQueue,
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
    queue,
  } = useAudioEngine();

  const { likedSongIds, toggleLike, playlists, addTrackToPlaylist, createPlaylist } = useAuth();
  const { showToast } = useToast();
  const [lyricsData, setLyricsData] = useState<LyricsData | null>(null);
  const [viewMode, setViewMode] = useState<'center' | 'kinetic' | 'scroll'>('center');
  const [glowColor, setGlowColor] = useState<string>('#0033FF');
  const [showPlaylistSheet, setShowPlaylistSheet] = useState(false);
  const [newPlName, setNewPlName] = useState('');
  const activeLineRef = useRef<HTMLParagraphElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const workflowIconRef = useRef<WorkflowIconHandle | null>(null);

  const isLiked = currentTrack ? likedSongIds.has(currentTrack.id) : false;
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  // Sample vibrant accent color from album art for the funky screen-edge outline glow
  useEffect(() => {
    if (!currentTrack?.artworkUrl) {
      setGlowColor('#0033FF');
      return;
    }

    const fallback = getFallbackGlowColor(currentTrack.id || currentTrack.title);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = currentTrack.artworkUrl;

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 24;
        const ctx = canvas.getContext('2d');
        if (!ctx) return setGlowColor(fallback);
        ctx.drawImage(img, 0, 0, 24, 24);
        const data = ctx.getImageData(0, 0, 24, 24).data;

        let bestR = 0,
          bestG = 51,
          bestB = 255,
          bestScore = -1;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;
          const lum = (r + g + b) / (3 * 255);
          // Favor vivid, non-black, non-pure-white colors
          const score = sat * 2 + (lum > 0.2 && lum < 0.85 ? 1 : 0);
          if (score > bestScore) {
            bestScore = score;
            bestR = r;
            bestG = g;
            bestB = b;
          }
        }

        if (bestScore > 0.8) {
          setGlowColor(`rgb(${bestR}, ${bestG}, ${bestB})`);
        } else {
          setGlowColor(fallback);
        }
      } catch {
        setGlowColor(fallback);
      }
    };

    img.onerror = () => setGlowColor(fallback);
  }, [currentTrack?.id, currentTrack?.artworkUrl]);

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
    let isCancelled = false;

    lyricsService
      .getLyrics(currentTrack.title, currentTrack.artist, currentTrack.duration)
      .then((data) => {
        if (!isCancelled) setLyricsData(data);
      })
      .catch(() => {});

    return () => {
      isCancelled = true;
    };
  }, [currentTrack?.id, isOpen]);

  useEffect(() => {
    if (viewMode === 'scroll' && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [currentTime, isOpen, viewMode]);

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

  const activeLine =
    lyricsData?.synced && activeLyricIndex >= 0
      ? lyricsData.lines[activeLyricIndex]
      : lyricsData?.synced && lyricsData.lines.length > 0
      ? lyricsData.lines[0]
      : null;

  const prevLine =
    lyricsData?.synced && activeLyricIndex > 0
      ? lyricsData.lines[activeLyricIndex - 1]
      : null;

  const nextLine =
    lyricsData?.synced && activeLyricIndex >= 0 && activeLyricIndex + 1 < lyricsData.lines.length
      ? lyricsData.lines[activeLyricIndex + 1]
      : null;

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressBarRef.current || !duration) return;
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

  const activeWords = activeLine ? activeLine.text.split(/\s+/).filter(Boolean) : [];

  return (
    <div className="fixed inset-0 z-[60] bg-[#050507] flex flex-col justify-between overflow-hidden select-none animate-in fade-in duration-300">
      {/* Focused Radial Ambient Spotlight behind Artwork (Deep Obsidian edges so outline pops cleanly) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-all duration-1000"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${glowColor}38 0%, ${glowColor}14 32%, #050507 72%)`,
        }}
      />

      {/* Funky Screen-Edge Neon Glow Outline Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 transition-all duration-700"
        style={{
          border: `3px solid ${glowColor}`,
          boxShadow: `inset 0 0 36px ${glowColor}, inset 0 0 10px ${glowColor}`,
        }}
      />

      {/* Top Bar (Clean & Uncluttered) */}
      <div className="relative z-10 px-4 sm:px-8 pt-4 sm:pt-5 pb-2 flex items-center justify-between shrink-0">
        <div className="hidden sm:flex items-center gap-2.5">
          <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium text-white/75 bg-white/10">
            {quality.toUpperCase()}
          </span>
          <span className="text-xs text-white/60 font-medium">
            Clox Stage
          </span>
        </div>

        {/* Mode Switcher: Player / Kinetic / Lyrics */}
        <div className="flex items-center gap-1 bg-white/5 backdrop-blur-xl p-1 rounded-full border border-white/10 mx-auto sm:mx-0">
          <button
            onClick={() => setViewMode('center')}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
              viewMode === 'center'
                ? 'bg-white text-black'
                : 'text-white/75 hover:text-white'
            }`}
          >
            Player
          </button>
          <button
            onClick={() => setViewMode('kinetic')}
            onMouseEnter={() => workflowIconRef.current?.startAnimation()}
            onMouseLeave={() => workflowIconRef.current?.stopAnimation()}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
              viewMode === 'kinetic'
                ? 'bg-white text-black'
                : 'text-white/75 hover:text-white'
            }`}
          >
            <WorkflowIcon ref={workflowIconRef} size={13} />
            <span>Kinetic</span>
          </button>
          <button
            onClick={() => setViewMode('scroll')}
            className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
              viewMode === 'scroll'
                ? 'bg-white text-black'
                : 'text-white/75 hover:text-white'
            }`}
          >
            <AlignLeft className="w-3 h-3" />
            <span>Lyrics</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {onOpenQueue && (
            <button
              onClick={onOpenQueue}
              className="relative p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              title="View Up Next Queue"
            >
              <ListMusic className="w-4 h-4" />
              {queue.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-white text-black text-[9px] font-bold flex items-center justify-center">
                  {queue.length}
                </span>
              )}
            </button>
          )}

          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Exit Fullscreen (Esc)"
          >
            <Minimize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* STAGE CENTER */}
      <div className="relative z-10 flex-1 max-w-6xl mx-auto w-full px-5 sm:px-8 flex flex-col items-center justify-center min-h-0">
        {/* VIEW 1: PLAYER VIEW — Desktop: Pic Left + Kinetic Lyrics Right | Mobile: Clean Centered Artwork */}
        {viewMode === 'center' && (
          <div
            className={`w-full flex flex-col ${
              lyricsData?.synced && activeLine ? 'md:grid md:grid-cols-12 md:gap-10 md:items-center' : 'items-center'
            } animate-in fade-in duration-300`}
          >
            {/* Left / Center: Artwork + Title + Like & Add to Playlist */}
            <div
              className={`flex flex-col items-center text-center ${
                lyricsData?.synced && activeLine ? 'md:col-span-6' : 'w-full max-w-md'
              }`}
            >
              <div
                className={`w-60 h-60 sm:w-72 sm:h-72 md:w-[320px] md:h-[320px] rounded-2xl overflow-hidden border border-white/15 mb-5 transition-all duration-500 ease-out ${
                  isPlaying
                    ? 'scale-100 shadow-[0_30px_80px_rgba(0,0,0,0.85)]'
                    : 'scale-[0.94] opacity-90 shadow-[0_14px_35px_rgba(0,0,0,0.6)]'
                }`}
                style={{
                  boxShadow: isPlaying
                    ? `0 24px 70px rgba(0,0,0,0.8), 0 0 48px ${glowColor}50`
                    : undefined,
                }}
              >
                <img
                  src={currentTrack.artworkUrl || '/favicon.svg'}
                  alt={currentTrack.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex items-center justify-center gap-3 w-full max-w-sm px-2">
                <div className="min-w-0 text-center">
                  <h1 className="text-xl sm:text-2xl font-black text-white truncate tracking-tight font-['Plus_Jakarta_Sans']">
                    {currentTrack.title}
                  </h1>
                  <button
                    onClick={handleArtistClick}
                    className="text-xs sm:text-sm text-white/65 hover:text-white hover:underline truncate mt-0.5 block mx-auto"
                  >
                    {currentTrack.artist}
                  </button>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    onClick={() => toggleLike(currentTrack)}
                    className="p-2 text-white/70 hover:text-[#99FFE4] transition-colors"
                    title={isLiked ? 'Unlike' : 'Like'}
                  >
                    <Heart
                      className={`w-5 h-5 ${
                        isLiked ? 'fill-[#99FFE4] text-[#99FFE4]' : ''
                      }`}
                    />
                  </button>
                  <button
                    onClick={() => setShowPlaylistSheet(true)}
                    className="p-2 text-white/70 hover:text-white transition-colors"
                    title="Add to Playlist"
                  >
                    <ListPlus className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column (Desktop): Live Kinetic Typography Lyrics beside the Pic */}
            {lyricsData?.synced && activeLine && (
              <div
                onClick={() => setViewMode('kinetic')}
                className="hidden md:flex md:col-span-6 flex-col items-start justify-center text-left space-y-5 cursor-pointer pl-4"
                title="Click for full Kinetic Stage"
              >
                {prevLine && (
                  <p className="text-base font-bold text-white/25 blur-[0.5px] line-clamp-1">
                    {prevLine.text}
                  </p>
                )}

                <div
                  key={`side_${activeLyricIndex}_${activeLine.timeMs}`}
                  className="flex flex-wrap items-center justify-start gap-x-3 gap-y-2.5"
                >
                  {activeWords.map((word, wIdx) => {
                    const isHeroWord =
                      wIdx === 0 || (activeWords.length > 3 && wIdx === activeWords.length - 1);
                    return (
                      <span
                        key={`${wIdx}_${word}`}
                        style={{
                          animationDelay: `${wIdx * 50}ms`,
                          backgroundColor: isHeroWord ? glowColor : 'transparent',
                          color: '#FFFFFF',
                          textShadow: isHeroWord
                            ? '0 2px 10px rgba(0,0,0,0.45)'
                            : `0 6px 26px ${glowColor}88`,
                        }}
                        className={`animate-kinetic-word font-['Plus_Jakarta_Sans'] font-black tracking-tight leading-none ${
                          isHeroWord
                            ? 'px-3.5 py-1.5 rounded-lg text-3xl lg:text-5xl shadow-xl'
                            : 'text-3xl lg:text-5xl'
                        }`}
                      >
                        {word}
                      </span>
                    );
                  })}
                </div>

                {nextLine && (
                  <p className="text-lg font-bold text-white/45 line-clamp-1">
                    {nextLine.text}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* VIEW 2: KINETIC TYPOGRAPHY LYRIC STAGE (Images 3 & 4 style!) */}
        {viewMode === 'kinetic' && (
          <div className="w-full max-w-3xl flex flex-col items-center justify-center text-center space-y-6 py-4">
            {lyricsData?.synced && activeLine ? (
              <>
                {prevLine && (
                  <p className="text-sm sm:text-base font-bold text-white/25 blur-[0.5px] line-clamp-1">
                    {prevLine.text}
                  </p>
                )}

                {/* Kinetic Word-by-Word Popping Headline */}
                <div
                  key={`${activeLyricIndex}_${activeLine.timeMs}`}
                  className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:gap-x-4 sm:gap-y-3 py-2"
                >
                  {activeWords.map((word, wIdx) => {
                    // Highlight first or key punchy word with bold inverted badge (like "Can't" in Image 3)
                    const isHeroWord = wIdx === 0 || (activeWords.length > 3 && wIdx === activeWords.length - 1);
                    return (
                      <span
                        key={`${wIdx}_${word}`}
                        style={{
                          animationDelay: `${wIdx * 55}ms`,
                          backgroundColor: isHeroWord ? glowColor : 'transparent',
                          color: '#FFFFFF',
                          textShadow: isHeroWord
                            ? '0 2px 10px rgba(0,0,0,0.4)'
                            : `0 6px 28px ${glowColor}88`,
                        }}
                        className={`animate-kinetic-word font-['Plus_Jakarta_Sans'] font-black tracking-tight leading-none ${
                          isHeroWord
                            ? 'px-3.5 py-1.5 sm:px-5 sm:py-2 rounded-lg text-4xl sm:text-6xl md:text-7xl shadow-2xl'
                            : 'text-4xl sm:text-6xl md:text-7xl'
                        }`}
                      >
                        {word}
                      </span>
                    );
                  })}
                </div>

                {nextLine && (
                  <p className="text-base sm:text-lg font-bold text-white/45 line-clamp-1">
                    {nextLine.text}
                  </p>
                )}
              </>
            ) : lyricsData?.plainText ? (
              <div className="max-h-[55vh] overflow-y-auto px-4 text-white/85 text-xl sm:text-2xl font-bold whitespace-pre-line leading-relaxed scrollbar-none">
                {lyricsData.plainText}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 text-white/50">
                <Mic2 className="w-8 h-8 opacity-40" />
                <span className="text-sm">No synced lyrics available for this track</span>
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: APPLE MUSIC SCROLL LYRICS */}
        {viewMode === 'scroll' && (
          <div className="w-full max-w-2xl h-full max-h-[58vh] overflow-y-auto py-8 px-2 space-y-5 scrollbar-none flex flex-col justify-start [mask-image:linear-gradient(to_bottom,transparent,black_10%,black_85%,transparent)]">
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
        )}
      </div>

      {/* Bottom Controls (Compact Centered Pill Style like Image 2) */}
      <div className="relative z-10 max-w-2xl mx-auto w-full px-6 pb-7 pt-2 shrink-0">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-xs font-mono tabular-nums text-white/60 w-10 text-right">
            {formatDuration(currentTime)}
          </span>
          <div
            ref={progressBarRef}
            onClick={handleSeek}
            className="flex-1 py-2 cursor-pointer group"
          >
            <div className="w-full h-1 bg-white/20 rounded-full">
              <div
                style={{ width: `${progressPercent}%`, backgroundColor: '#FFFFFF' }}
                className="h-1 rounded-full"
              />
            </div>
          </div>
          <span className="text-xs font-mono tabular-nums text-white/60 w-10">
            {formatDuration(duration)}
          </span>
        </div>

        <div className="flex items-center justify-center gap-4 sm:gap-6">
          <button
            onClick={toggleShuffle}
            className={`w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors ${
              isShuffled ? 'text-[#99FFE4]' : 'text-white/75'
            }`}
            title="Shuffle"
          >
            <Shuffle className="w-4 h-4" />
          </button>

          <button
            onClick={prevTrack}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-transform active:scale-95"
            title="Previous"
          >
            <SkipBack className="w-5 h-5 fill-current" />
          </button>

          <button
            onClick={togglePlayPause}
            className="w-13 h-13 rounded-full bg-white hover:bg-zinc-200 active:scale-95 text-black flex items-center justify-center shadow-xl transition-all"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-black" />
            ) : (
              <Play className="w-5 h-5 fill-black ml-0.5" />
            )}
          </button>

          <button
            onClick={nextTrack}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-transform active:scale-95"
            title="Next"
          >
            <SkipForward className="w-5 h-5 fill-current" />
          </button>

          <button
            onClick={cycleRepeatMode}
            className={`w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors ${
              repeatMode !== 'off' ? 'text-[#99FFE4]' : 'text-white/75'
            }`}
            title="Repeat"
          >
            {repeatMode === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
          </button>

          <div className="hidden sm:flex items-center gap-2 ml-2 pl-3 border-l border-white/15">
            <button onClick={toggleMute} className="text-white/70 hover:text-white">
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-20 h-1 bg-white/20 rounded-full appearance-none accent-white cursor-pointer"
            />
          </div>
        </div>
      </div>
      {/* Non-intrusive Add-to-Playlist Bottom Sheet Overlay (never interrupts playback) */}
      {showPlaylistSheet && (
        <div
          onClick={() => setShowPlaylistSheet(false)}
          className="fixed inset-0 z-[65] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-[#141418] border border-white/10 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="min-w-0 pr-3">
                <h3 className="text-base font-bold text-white font-['Plus_Jakarta_Sans']">
                  Add to playlist
                </h3>
                <p className="text-xs text-[#8F8F99] truncate">
                  {currentTrack.title} • {currentTrack.artist}
                </p>
              </div>
              <button
                onClick={() => setShowPlaylistSheet(false)}
                className="p-1.5 rounded-full text-[#8F8F99] hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Inline New Playlist */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const name = newPlName.trim();
                if (!name) return;
                const pl = await createPlaylist(name);
                await addTrackToPlaylist(pl.id, currentTrack);
                setNewPlName('');
                setShowPlaylistSheet(false);
                showToast(`Saved to "${pl.name}"`, 'success');
              }}
              className="flex items-center gap-2 bg-[#1C1C22] rounded-xl px-3 py-2 border border-white/10"
            >
              <Plus className="w-4 h-4 text-[#8F8F99] shrink-0" />
              <input
                type="text"
                value={newPlName}
                onChange={(e) => setNewPlName(e.target.value)}
                placeholder="New playlist name..."
                className="flex-1 bg-transparent text-xs text-white placeholder-[#8F8F99] focus:outline-none"
              />
              {newPlName.trim() && (
                <button
                  type="submit"
                  className="px-3 py-1 rounded-full bg-white text-black text-[11px] font-bold"
                >
                  Create & Add
                </button>
              )}
            </form>

            {/* Existing Playlists */}
            <div className="max-h-60 overflow-y-auto space-y-1.5 scrollbar-none">
              {playlists.length === 0 ? (
                <p className="text-xs text-[#8F8F99] text-center py-4">
                  Type a name above to create your first playlist.
                </p>
              ) : (
                playlists.map((pl) => {
                  const alreadyIn = (pl.tracks || []).some((t) => t.id === currentTrack.id);
                  return (
                    <button
                      key={pl.id}
                      onClick={async () => {
                        if (!alreadyIn) {
                          await addTrackToPlaylist(pl.id, currentTrack);
                          showToast(`Added to "${pl.name}"`, 'success');
                        }
                        setShowPlaylistSheet(false);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-left"
                    >
                      <div className="min-w-0 pr-3">
                        <div className="text-sm font-semibold text-white truncate">
                          {pl.name}
                        </div>
                        <div className="text-[11px] text-[#8F8F99]">
                          {pl.trackCount ?? pl.tracks?.length ?? 0} songs
                        </div>
                      </div>
                      {alreadyIn ? (
                        <span className="flex items-center gap-1 text-xs font-semibold text-[#99FFE4]">
                          <Check className="w-4 h-4" />
                          Added
                        </span>
                      ) : (
                        <Plus className="w-4 h-4 text-white/70 shrink-0" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
