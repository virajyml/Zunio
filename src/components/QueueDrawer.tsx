import React, { useState, useEffect, useRef } from 'react';
import { X, Trash2, ChevronUp, ChevronDown, Music, Play, Mic2, ListOrdered } from 'lucide-react';
import { useAudioEngine } from '@/context/AudioEngineContext';
import { lyricsService } from '@/services/lyricsService';
import type { LyricsData } from '@/types/music';

interface QueueDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'queue' | 'lyrics';
}

export const QueueDrawer: React.FC<QueueDrawerProps> = ({
  isOpen,
  onClose,
  defaultTab = 'queue',
}) => {
  const {
    queue,
    queueIndex,
    currentTrack,
    currentTime,
    playTrack,
    removeFromQueue,
    reorderQueue,
    clearQueue,
    seek,
  } = useAudioEngine();

  const [activeTab, setActiveTab] = useState<'queue' | 'lyrics'>(defaultTab);
  const [lyricsData, setLyricsData] = useState<LyricsData | null>(null);
  const [loadingLyrics, setLoadingLyrics] = useState(false);
  const activeLineRef = useRef<HTMLDivElement | null>(null);
  const lyricsContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    if (!currentTrack) {
      setLyricsData(null);
      return;
    }
    let isCancelled = false;
    setLoadingLyrics(true);

    lyricsService
      .getLyrics(currentTrack.title, currentTrack.artist, currentTrack.duration)
      .then((data) => {
        if (!isCancelled) {
          setLyricsData(data);
          setLoadingLyrics(false);
        }
      })
      .catch(() => {
        if (!isCancelled) setLoadingLyrics(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [currentTrack?.id]);

  useEffect(() => {
    if (activeTab === 'lyrics' && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [currentTime, activeTab]);

  if (!isOpen) return null;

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

  return (
    <div className="fixed top-0 right-0 bottom-0 md:bottom-[72px] w-full sm:w-96 bg-[#09090B]/98 border-l border-[#1F1F23] backdrop-blur-2xl z-[70] flex flex-col shadow-2xl animate-in slide-in-from-right duration-200">
      {/* Header & Tabs */}
      <div className="p-4 border-b border-[#1F1F23] flex items-center justify-between">
        <div className="flex items-center gap-1 bg-[#121214] p-1 rounded-xl border border-[#27272A]/60">
          <button
            onClick={() => setActiveTab('queue')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'queue'
                ? 'bg-[#27272A] text-white shadow-sm'
                : 'text-[#8F8F99] hover:text-[#F4F4F5]'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5" />
            <span>Up Next ({queue.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('lyrics')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'lyrics'
                ? 'bg-[#27272A] text-white shadow-sm'
                : 'text-[#8F8F99] hover:text-[#F4F4F5]'
            }`}
          >
            <Mic2 className="w-3.5 h-3.5" />
            <span>Lyrics</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'queue' && queue.length > 1 && (
            <button
              onClick={clearQueue}
              title="Clear Queue"
              className="p-1.5 rounded-lg text-[#8F8F99] hover:text-white hover:bg-[#18181C] transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8F8F99] hover:text-[#F4F4F5] hover:bg-[#101010] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* QUEUE TAB */}
      {activeTab === 'queue' && (
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {queue.length === 0 ? (
            <div className="py-20 text-center text-xs text-[#8F8F99]">
              <Music className="w-8 h-8 mx-auto mb-2 opacity-30" />
              Queue is empty. Select songs to queue up.
            </div>
          ) : (
            queue.map((track, idx) => {
              const isCurrent = idx === queueIndex;
              return (
                <div
                  key={`${track.id}_${idx}`}
                  className={`group flex items-center justify-between p-2.5 rounded-xl transition-all border ${
                    isCurrent
                      ? 'bg-[#171717] border-[#0033FF]/40'
                      : 'hover:bg-[#101010] border-transparent'
                  }`}
                >
                  <div
                    onClick={() => playTrack(track)}
                    className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="relative shrink-0">
                      <img
                        src={track.artworkUrl || '/favicon.svg'}
                        alt={track.title}
                        className="w-10 h-10 rounded-lg object-cover border border-[#27272A]"
                      />
                      {isCurrent && (
                        <div className="absolute inset-0 bg-black/40 rounded-lg flex items-center justify-center">
                          <Play className="w-3.5 h-3.5 fill-white text-white" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div
                        className={`text-xs font-semibold truncate ${
                          isCurrent ? 'text-[#99FFE4]' : 'text-[#F4F4F5]'
                        }`}
                      >
                        {track.title}
                      </div>
                      <div className="text-[11px] text-[#8F8F99] truncate">{track.artist}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {idx > 0 && (
                      <button
                        onClick={() => reorderQueue(idx, idx - 1)}
                        className="p-1 text-[#8F8F99] hover:text-[#F4F4F5]"
                        title="Move Up"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {idx < queue.length - 1 && (
                      <button
                        onClick={() => reorderQueue(idx, idx + 1)}
                        className="p-1 text-[#8F8F99] hover:text-[#F4F4F5]"
                        title="Move Down"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => removeFromQueue(idx)}
                      className="p-1 text-[#8F8F99] hover:text-white"
                      title="Remove"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SYNCED LYRICS TAB (Spotify-style expressive lyrics with rich song backdrop) */}
      {activeTab === 'lyrics' && (
        <div className="relative flex-1 overflow-hidden flex flex-col">
          {/* Dynamic album art ambient color wash behind lyrics */}
          {currentTrack?.artworkUrl && (
            <div
              className="absolute inset-0 opacity-55 filter blur-[70px] saturate-150 scale-150 pointer-events-none transition-all duration-700"
              style={{
                backgroundImage: `url(${currentTrack.artworkUrl})`,
                backgroundPosition: 'center',
                backgroundSize: 'cover',
              }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/85 pointer-events-none" />

          <div
            ref={lyricsContainerRef}
            className="relative z-10 flex-1 overflow-y-auto px-6 py-8 space-y-5 select-none scrollbar-none"
          >
            {loadingLyrics ? (
              <div className="py-20 text-center text-xs text-[#8F8F99] space-y-2">
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto" />
                <span>Loading lyrics...</span>
              </div>
            ) : !lyricsData || (!lyricsData.synced && !lyricsData.plainText) ? (
              <div className="py-20 text-center text-xs text-[#8F8F99]">
                <Mic2 className="w-8 h-8 mx-auto mb-2 opacity-30" />
                No lyrics available for this track.
              </div>
            ) : lyricsData.synced ? (
              lyricsData.lines.map((line, idx) => {
                const isActive = idx === activeLyricIndex;
                const isPast = activeLyricIndex !== -1 && idx < activeLyricIndex;
                return (
                  <p
                    key={idx}
                    ref={isActive ? activeLineRef : null}
                    onClick={() => seek(line.timeMs / 1000)}
                    className={`cursor-pointer transition-all duration-500 ease-out font-['Plus_Jakarta_Sans'] tracking-tight leading-snug origin-left ${
                      isActive
                        ? 'text-white text-2xl font-extrabold opacity-100 scale-[1.02] blur-none'
                        : isPast
                        ? 'text-white/30 blur-[0.5px] hover:blur-none hover:text-white/80 text-lg font-bold'
                        : 'text-white/50 blur-[0.4px] hover:blur-none hover:text-white/90 text-lg font-bold'
                    }`}
                  >
                    {line.text}
                  </p>
                );
              })
            ) : (
              <div className="text-white/75 text-lg font-bold whitespace-pre-line leading-relaxed font-['Plus_Jakarta_Sans']">
                {lyricsData.plainText}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
