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
  const { currentTrack, isPlaying, currentTime, duration, togglePlayPause, nextTrack } = useAudioEngine();
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex flex-col">
      {/* Floating Apple-style Frosted Mini-Player */}
      {currentTrack && (
        <div
          onClick={onOpenFullscreen}
          className="relative mx-3 mb-2 px-3 py-2 rounded-2xl bg-[#141418]/90 border border-white/10 backdrop-blur-2xl flex items-center justify-between shadow-[0_12px_32px_rgba(0,0,0,0.65)] cursor-pointer overflow-hidden active:scale-[0.99] transition-transform"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
            <img
              src={currentTrack.artworkUrl || '/favicon.svg'}
              alt={currentTrack.title}
              className="w-10 h-10 rounded-lg object-cover shrink-0 bg-[#1C1C20]"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {currentTrack.title}
              </div>
              <div className="text-[11px] text-[#8F8F99] truncate">
                {currentTrack.artist}
              </div>
            </div>
          </div>

          <div
            className="flex items-center gap-1.5 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={togglePlayPause}
              className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center shadow-md active:scale-90 transition-transform"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 fill-black" /> : <Play className="w-3.5 h-3.5 fill-black ml-0.5" />}
            </button>
            <button
              onClick={nextTrack}
              className="p-2 text-white/75 hover:text-white active:scale-90 transition-transform"
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>
          </div>

          {/* Live bottom progress bar */}
          <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/10">
            <div
              style={{ width: `${progressPct}%` }}
              className="h-full bg-[#FA243C] transition-all duration-200"
            />
          </div>
        </div>
      )}

      {/* Bottom Tabs */}
      <nav className="h-14 pb-[env(safe-area-inset-bottom)] bg-[#141416]/85 border-t border-white/[0.08] flex items-center justify-around px-4 backdrop-blur-2xl">
        <button
          onClick={() => onSelectTab('home')}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium transition-colors active:scale-95 ${
            currentTab === 'home' ? 'text-[#FA243C] font-semibold' : 'text-[#8E8E93]'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </button>

        <button
          onClick={() => onSelectTab('search')}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium transition-colors active:scale-95 ${
            currentTab === 'search' ? 'text-[#FA243C] font-semibold' : 'text-[#8E8E93]'
          }`}
        >
          <Search className="w-5 h-5" />
          <span>Browse</span>
        </button>

        <button
          onClick={() => onSelectTab('library')}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium transition-colors active:scale-95 ${
            currentTab === 'library' ? 'text-[#FA243C] font-semibold' : 'text-[#8E8E93]'
          }`}
        >
          <Library className="w-5 h-5" />
          <span>Library</span>
        </button>

        <button
          onClick={() => onSelectTab('liked')}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium transition-colors active:scale-95 ${
            currentTab === 'liked' ? 'text-[#FA243C] font-semibold' : 'text-[#8E8E93]'
          }`}
        >
          <Heart className="w-5 h-5" />
          <span>Liked</span>
        </button>
      </nav>
    </div>
  );
};
