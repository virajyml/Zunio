import React from 'react';
import { Home, Search, Library, Heart, Play, Pause, SkipForward } from 'lucide-react';
import { useAudioEngine } from '@/context/AudioEngineContext';

interface MobileNavProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenFullscreen: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  currentTab,
  onSelectTab,
  onOpenFullscreen,
}) => {
  const { currentTrack, isPlaying, togglePlayPause, nextTrack } = useAudioEngine();

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex flex-col">
      {/* Floating Mini-Player */}
      {currentTrack && (
        <div
          onClick={onOpenFullscreen}
          className="mx-3 mb-2 px-3 py-2 rounded-2xl bg-[#101010]/95 border border-[#27272A] backdrop-blur-xl flex items-center justify-between shadow-2xl cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={currentTrack.artworkUrl || '/favicon.svg'}
              alt={currentTrack.title}
              className="w-10 h-10 rounded-lg object-cover border border-[#27272A] shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#F4F4F5] truncate">
                {currentTrack.title}
              </div>
              <div className="text-[10px] text-[#8F8F99] truncate">
                {currentTrack.artist}
              </div>
            </div>
          </div>

          <div
            className="flex items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={togglePlayPause}
              className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center shadow-md"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 fill-black" /> : <Play className="w-3.5 h-3.5 fill-black ml-0.5" />}
            </button>
            <button
              onClick={nextTrack}
              className="p-2 text-[#8F8F99] hover:text-[#F4F4F5]"
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>
          </div>
        </div>
      )}

      {/* Bottom Tabs */}
      <nav className="h-14 bg-[#09090B]/98 border-t border-[#27272A] flex items-center justify-around px-4 backdrop-blur-xl">
        <button
          onClick={() => onSelectTab('home')}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium transition-colors ${
            currentTab === 'home' ? 'text-[#99FFE4] font-bold' : 'text-[#8F8F99]'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Discover</span>
        </button>

        <button
          onClick={() => onSelectTab('search')}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium transition-colors ${
            currentTab === 'search' ? 'text-[#99FFE4] font-bold' : 'text-[#8F8F99]'
          }`}
        >
          <Search className="w-5 h-5" />
          <span>Search</span>
        </button>

        <button
          onClick={() => onSelectTab('library')}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium transition-colors ${
            currentTab === 'library' ? 'text-[#99FFE4] font-bold' : 'text-[#8F8F99]'
          }`}
        >
          <Library className="w-5 h-5" />
          <span>Library</span>
        </button>

        <button
          onClick={() => onSelectTab('liked')}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium transition-colors ${
            currentTab === 'liked' ? 'text-[#99FFE4] font-bold' : 'text-[#8F8F99]'
          }`}
        >
          <Heart className="w-5 h-5" />
          <span>Liked</span>
        </button>
      </nav>
    </div>
  );
};
