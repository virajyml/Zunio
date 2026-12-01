import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, Play, Pause, ChevronRight as ChevronIcon } from 'lucide-react';
import type { Track, Shelf as ShelfType } from '@/types/music';
import { useAudioEngine } from '@/context/AudioEngineContext';

interface ShelfProps {
  shelf: ShelfType;
  onSelectArtist?: (artistName: string) => void;
  onShowAll?: (shelf: ShelfType) => void;
}

export const Shelf: React.FC<ShelfProps> = ({ shelf, onSelectArtist, onShowAll }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { playTrack, togglePlayPause, currentTrack, isPlaying } = useAudioEngine();

  const handleScroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const scrollAmount = 650;
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  const tracks = shelf.items as Track[];

  return (
    <section className="my-8">
      {/* Header: Title with chevron, 'Show all' and navigation arrows (Spotify / Freefy style) */}
      <div className="flex items-center justify-between mb-3 px-1">
        <div
          onClick={() => onShowAll && onShowAll(shelf)}
          className="flex items-center gap-1.5 cursor-pointer group"
        >
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-[#F4F4F5] group-hover:underline font-['Plus_Jakarta_Sans']">
            {shelf.title}
          </h2>
          <ChevronIcon className="w-5 h-5 text-[#8F8F99] group-hover:text-[#F4F4F5] transition-colors" />
        </div>

        <div className="flex items-center gap-3">
          {onShowAll && (
            <button
              onClick={() => onShowAll(shelf)}
              className="text-xs font-semibold text-[#8F8F99] hover:text-[#F4F4F5] transition-colors"
            >
              Show all
            </button>
          )}

          <div className="flex items-center gap-1">
            <button
              onClick={() => handleScroll('left')}
              className="p-1 rounded-full hover:bg-[#18181C] text-[#8F8F99] hover:text-[#F4F4F5] transition-colors"
              title="Scroll left"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => handleScroll('right')}
              className="p-1 rounded-full hover:bg-[#18181C] text-[#8F8F99] hover:text-[#F4F4F5] transition-colors"
              title="Scroll right"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Scroll Track (Apple Music clean transparent artwork cards) */}
      <div
        ref={scrollRef}
        className="flex items-stretch gap-3.5 sm:gap-5 overflow-x-auto pb-3 scrollbar-none scroll-smooth snap-x snap-mandatory"
      >
        {tracks.map((track) => {
          const isCurrent = currentTrack?.id === track.id;
          return (
            <div
              key={track.id}
              onClick={() => playTrack(track, tracks)}
              className="group w-36 sm:w-44 md:w-48 shrink-0 snap-start cursor-pointer"
            >
              {/* Artwork Container */}
              <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#18181B] shadow-[0_8px_24px_rgba(0,0,0,0.45)] border border-white/[0.06]">
                <img
                  src={track.artworkUrl || '/favicon.svg'}
                  alt={track.title}
                  className="w-full h-full object-cover"
                />

                {/* Subtle dark vignette on hover */}
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none" />

                {/* Apple Music Frosted Circle Play Button (bottom-left) */}
                <div
                  className={`absolute left-2.5 bottom-2.5 transition-all duration-200 transform ${
                    isCurrent && isPlaying
                      ? 'opacity-100 translate-y-0 scale-100'
                      : 'opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0'
                  }`}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isCurrent) {
                        togglePlayPause();
                      } else {
                        playTrack(track, tracks);
                      }
                    }}
                    className={`w-9 h-9 rounded-full backdrop-blur-md flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition-all ${
                      isCurrent && isPlaying
                        ? 'bg-[#FA243C] text-white'
                        : 'bg-black/55 hover:bg-[#FA243C] text-white'
                    }`}
                  >
                    {isCurrent && isPlaying ? (
                      <Pause className="w-3.5 h-3.5 fill-white" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Title & Artist - Apple Music clean typography */}
              <div className="mt-2 px-0.5">
                <div
                  className={`text-[13px] font-medium truncate ${
                    isCurrent ? 'text-[#FA243C]' : 'text-[#F5F5F7]'
                  }`}
                >
                  {track.title}
                </div>
                <div
                  onClick={(e) => {
                    if (onSelectArtist && track.artist) {
                      e.stopPropagation();
                      const primary = track.artist.split(',')[0].trim();
                      onSelectArtist(primary);
                    }
                  }}
                  className="text-xs text-[#8E8E93] hover:underline hover:text-[#F5F5F7] truncate mt-0.5"
                >
                  {track.artist}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
