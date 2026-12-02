import React, { useEffect, useState } from 'react';
import { Play, Pause, Shuffle, Disc3, ArrowLeft, Clock3 } from 'lucide-react';
import { musicEngine } from '@/services/musicEngine';
import { TrackRow } from '@/components/TrackRow';
import { useAudioEngine } from '@/context/AudioEngineContext';
import type { Album } from '@/types/music';

interface AlbumDetailProps {
  albumId: string;
  onNavigateBack?: () => void;
  onSelectArtist?: (artistName: string) => void;
  onSelectAlbum?: (albumId: string) => void;
}

export const AlbumDetail: React.FC<AlbumDetailProps> = ({
  albumId,
  onNavigateBack,
  onSelectArtist,
  onSelectAlbum,
}) => {
  const [album, setAlbum] = useState<Album | null>(null);
  const [loading, setLoading] = useState(true);
  const { playTrack, togglePlayPause, currentTrack, isPlaying, toggleShuffle } = useAudioEngine();

  useEffect(() => {
    let isCancelled = false;
    setLoading(true);

    musicEngine
      .getAlbum(albumId)
      .then((data) => {
        if (!isCancelled) {
          setAlbum(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!isCancelled) setLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [albumId]);

  if (loading) {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in">
        <div className="h-64 rounded-2xl bg-[#121214] animate-shimmer" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 rounded-lg bg-[#121214] animate-shimmer" />
          ))}
        </div>
      </div>
    );
  }

  if (!album) {
    return (
      <div className="p-8 text-center text-[#8F8F99] py-28 space-y-3">
        <Disc3 className="w-12 h-12 mx-auto opacity-30" />
        <p className="text-base text-white">Album unavailable</p>
        {onNavigateBack && (
          <button
            onClick={onNavigateBack}
            className="text-xs text-[#99FFE4] hover:underline"
          >
            Go back
          </button>
        )}
      </div>
    );
  }

  const tracks = album.tracks || [];
  const totalDuration = tracks.reduce((acc, t) => acc + (t.duration || 0), 0);
  const totalMinutes = Math.floor(totalDuration / 60);

  const isAlbumPlaying =
    isPlaying && currentTrack && tracks.some((t) => t.id === currentTrack.id);

  const handlePlayAll = () => {
    if (tracks.length === 0) return;
    if (isAlbumPlaying) {
      togglePlayPause();
    } else {
      playTrack(tracks[0], tracks);
    }
  };

  const handleShuffle = () => {
    if (tracks.length > 0) {
      toggleShuffle();
      const rand = Math.floor(Math.random() * tracks.length);
      playTrack(tracks[rand], tracks);
    }
  };

  return (
    <div className="min-h-full pb-16 animate-in fade-in duration-200">
      {/* 1. APPLE MUSIC / SPOTIFY-STYLE AMBIENT ALBUM HERO */}
      <div className="relative px-6 md:px-8 pt-6 pb-8 overflow-hidden">
        {album.artworkUrl && (
          <div
            className="absolute inset-0 opacity-45 filter blur-[90px] saturate-150 scale-125 pointer-events-none"
            style={{
              backgroundImage: `url(${album.artworkUrl})`,
              backgroundPosition: 'center',
              backgroundSize: 'cover',
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-[#09090B]/65 to-[#09090B] pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto space-y-6">
          {onNavigateBack && (
            <button
              onClick={onNavigateBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/75 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          )}

          <div className="flex flex-col md:flex-row items-center md:items-end gap-6 md:gap-8">
            <div className="w-44 h-44 md:w-56 md:h-56 rounded-lg bg-[#18181B] shadow-[0_16px_48px_rgba(0,0,0,0.65)] overflow-hidden shrink-0">
              <img
                src={album.artworkUrl || '/favicon.svg'}
                alt={album.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-2.5 text-center md:text-left flex-1 min-w-0">
              <span className="text-xs font-semibold text-white/90">Album</span>
              <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tight truncate font-['Plus_Jakarta_Sans']">
                {album.title}
              </h1>

              <div className="flex items-center justify-center md:justify-start gap-1.5 text-xs sm:text-sm text-white/80 flex-wrap pt-1">
                <button
                  onClick={() =>
                    onSelectArtist && onSelectArtist(album.artist.split(',')[0].trim())
                  }
                  className="font-bold text-white hover:underline"
                >
                  {album.artist}
                </button>
                {album.year && (
                  <>
                    <span className="text-white/50">•</span>
                    <span className="text-white/70">{album.year}</span>
                  </>
                )}
                <span className="text-white/50">•</span>
                <span className="text-white/70">
                  {tracks.length} {tracks.length === 1 ? 'song' : 'songs'}
                  {tracks.length > 0 && (
                    <>
                      {totalMinutes >= 1 ? `, ${totalMinutes} min` : `, ${totalDuration} sec`}
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. ACTION BAR & TRACKLIST */}
      <div className="max-w-7xl mx-auto px-6 md:px-8 space-y-6">
        <div className="flex items-center gap-5 py-2">
          <button
            onClick={handlePlayAll}
            disabled={tracks.length === 0}
            className="w-14 h-14 rounded-full bg-white hover:bg-zinc-200 hover:scale-105 active:scale-95 text-black flex items-center justify-center shadow-xl transition-all disabled:opacity-30"
            title={isAlbumPlaying ? 'Pause' : 'Play'}
          >
            {isAlbumPlaying ? (
              <Pause className="w-6 h-6 fill-black" />
            ) : (
              <Play className="w-6 h-6 fill-black ml-0.5" />
            )}
          </button>

          <button
            onClick={handleShuffle}
            disabled={tracks.length === 0}
            className="p-2 text-[#8F8F99] hover:text-white transition-colors disabled:opacity-30"
            title="Shuffle play"
          >
            <Shuffle className="w-6 h-6" />
          </button>
        </div>

        {/* Tracklist Table */}
        <div>
          <div className="flex items-center justify-between px-3 pb-2 mb-2 border-b border-white/10 text-xs font-medium text-[#8F8F99] select-none">
            <div className="flex items-center gap-3.5 flex-1 min-w-0">
              <span className="w-6 text-center">#</span>
              <span>Title</span>
            </div>
            <div className="hidden md:block w-1/3 pr-4">Album</div>
            <div className="flex items-center justify-end gap-3 w-24">
              <Clock3 className="w-4 h-4 mr-7" />
            </div>
          </div>

          <div className="space-y-0.5">
            {tracks.map((track, idx) => (
              <TrackRow
                key={`${track.id}_${idx}`}
                track={track}
                index={idx}
                playlistContext={tracks}
                onSelectArtist={onSelectArtist}
                onSelectAlbum={onSelectAlbum}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
