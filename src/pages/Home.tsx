import React, { useEffect, useState } from 'react';
import { ChevronRight, Play } from 'lucide-react';
import { Shelf } from '@/components/Shelf';
import { GenreSection } from '@/components/GenreSection';
import { HeroCampaignCard } from '@/components/HeroCampaignCard';
import { musicEngine } from '@/services/musicEngine';
import { dbService } from '@/services/dbService';
import { useAuth } from '@/context/AuthContext';
import { useAudioEngine } from '@/context/AudioEngineContext';
import type { Shelf as ShelfType, HistoryEntry, Track } from '@/types/music';

interface HomeProps {
  onSelectArtist?: (artistName: string) => void;
  onSelectGenre?: (genreName: string) => void;
  onShowAll?: (shelf: ShelfType) => void;
}

export const Home: React.FC<HomeProps> = ({ onSelectArtist, onSelectGenre, onShowAll }) => {
  const [shelves, setShelves] = useState<ShelfType[]>([]);
  const [heroTrack, setHeroTrack] = useState<Track | undefined>(undefined);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { playTrack, currentTrack, isPlaying } = useAudioEngine();

  useEffect(() => {
    let isCancelled = false;
    musicEngine
      .getDiscoverShelves()
      .then((data) => {
        if (!isCancelled) {
          setShelves(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.warn('Discover load failed:', err);
        if (!isCancelled) setLoading(false);
      });

    musicEngine
      .searchTracks('Last Christmas Wham', 1, 2)
      .then((res) => {
        if (!isCancelled && res.length > 0) {
          setHeroTrack(res[0]);
        }
      })
      .catch(() => {});

    const unsubHistory = dbService.subscribeHistory(user?.uid || 'local_guest', (entries) => {
      if (!isCancelled) setHistory(entries);
    });

    const handleVibeUpdate = (e: Event) => {
      const artistName = (e as CustomEvent<string>).detail;
      if (!artistName) return;
      musicEngine.getVibeShelf(artistName).then((updatedVibeShelf) => {
        if (!isCancelled) {
          setShelves((prev) =>
            prev.map((s) => (s.id === 'vibe-match' ? updatedVibeShelf : s))
          );
        }
      });
    };
    window.addEventListener('clox:vibe-updated', handleVibeUpdate);

    return () => {
      isCancelled = true;
      unsubHistory();
      window.removeEventListener('clox:vibe-updated', handleVibeUpdate);
    };
  }, [user?.uid]);

  const featuredTrack = heroTrack || (shelves[0]?.items?.[0] as Track | undefined);
  const topHitsShelf = shelves.find((s) => s.id === 'trending-now');
  const englishGoatsShelf = shelves.find((s) => s.id === 'english-goats');
  const vibeShelf = shelves.find((s) => s.id === 'vibe-match');
  const allTimeShelf = shelves.find((s) => s.id === 'all-time-favorites');

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-7 md:space-y-10 animate-in fade-in duration-200">
      {/* Editorial Split Hero Banner (Matching User Reference Image) */}
      <HeroCampaignCard
        featuredTrack={featuredTrack}
        onPlay={(track) => {
          const toPlay = track || featuredTrack;
          if (toPlay) {
            playTrack(toPlay, [toPlay, ...((shelves[0]?.items as Track[]) || [])]);
          }
        }}
      />

      {/* Shimmer Skeleton Loaders */}
      {loading && (
        <div className="space-y-8">
          {[1, 2].map((s) => (
            <div key={s} className="space-y-4">
              <div className="h-6 w-48 bg-[#171717] rounded-lg animate-shimmer" />
              <div className="flex gap-4 overflow-hidden">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="w-44 h-56 bg-[#171717] rounded-xl animate-shimmer shrink-0" />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 1. Today's Top Hits Shelf */}
      {!loading && topHitsShelf && (
        <Shelf
          shelf={topHitsShelf}
          onSelectArtist={onSelectArtist}
          onShowAll={onShowAll}
        />
      )}

      {/* 2. English GOATs / Hall of Fame Shelf */}
      {!loading && englishGoatsShelf && (
        <Shelf
          shelf={englishGoatsShelf}
          onSelectArtist={onSelectArtist}
          onShowAll={onShowAll}
        />
      )}

      {/* 3. Genres Section (16 colored genre cards matching user reference) */}
      {!loading && (
        <GenreSection
          onSelectGenre={(genreName) => {
            if (onSelectGenre) onSelectGenre(genreName);
          }}
        />
      )}

      {/* 4. Dynamic Vibe Match Shelf */}
      {!loading && vibeShelf && (
        <Shelf
          shelf={vibeShelf}
          onSelectArtist={onSelectArtist}
          onShowAll={onShowAll}
        />
      )}

      {/* 5. All-Time Favorites Shelf */}
      {!loading && allTimeShelf && (
        <Shelf
          shelf={allTimeShelf}
          onSelectArtist={onSelectArtist}
          onShowAll={onShowAll}
        />
      )}

      {/* Jump Back In (History Shelf in clean Freefy / Spotify card style) */}
      {!loading && history.length > 0 && (
        <section className="my-8">
          <div className="flex items-center gap-1.5 mb-3 px-1 cursor-pointer group">
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-[#F4F4F5] group-hover:underline font-['Plus_Jakarta_Sans']">
              Jump Back In
            </h2>
            <ChevronRight className="w-5 h-5 text-[#8F8F99] group-hover:text-[#F4F4F5]" />
          </div>
          <div className="flex gap-4 overflow-x-auto pb-3 scrollbar-none">
            {history.slice(0, 10).map((entry) => {
              const isCurrent = currentTrack?.id === entry.track.id;
              return (
                <div
                  key={entry.id}
                  onClick={() => playTrack(entry.track)}
                  className="group w-44 md:w-48 shrink-0 p-3 rounded-lg bg-[#121214] hover:bg-[#18181C] border border-transparent hover:border-[#27272A]/50 cursor-pointer transition-all duration-200"
                >
                  <div className="relative aspect-square w-full rounded-md overflow-hidden bg-[#101010] shadow-md">
                    <img
                      src={entry.track.artworkUrl || '/favicon.svg'}
                      alt={entry.track.title}
                      className="w-full h-full object-cover"
                    />
                    <div
                      className={`absolute left-3 bottom-3 transition-all duration-200 transform ${
                        isCurrent && isPlaying
                          ? 'opacity-100 translate-y-0 scale-100'
                          : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-transform">
                        <Play className="w-4 h-4 fill-black ml-0.5" />
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5">
                    <div
                      className={`text-sm font-semibold truncate ${
                        isCurrent ? 'text-[#99FFE4]' : 'text-[#F4F4F5]'
                      }`}
                    >
                      {entry.track.title}
                    </div>
                    <div
                      onClick={(e) => {
                        if (onSelectArtist && entry.track.artist) {
                          e.stopPropagation();
                          onSelectArtist(entry.track.artist.split(',')[0].trim());
                        }
                      }}
                      className="text-xs text-[#8F8F99] hover:underline hover:text-[#F4F4F5] truncate mt-1"
                    >
                      {entry.track.artist}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
