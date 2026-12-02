import React, { useState } from 'react';
import {
  Grid,
  List,
  Heart,
  Plus,
  ListMusic,
  Play,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAudioEngine } from '@/context/AudioEngineContext';
import { useToast } from '@/components/Toast';

interface LibraryProps {
  onSelectPlaylist: (playlistId: string) => void;
  onSelectLiked: () => void;
}

export const Library: React.FC<LibraryProps> = ({
  onSelectPlaylist,
  onSelectLiked,
}) => {
  const { playlists, likedSongs, createPlaylist } = useAuth();
  const { showToast } = useToast();
  const { playTrack } = useAudioEngine();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filter, setFilter] = useState<'all' | 'playlists' | 'liked'>('all');
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const pl = await createPlaylist(trimmed);
    setNewName('');
    setIsCreating(false);
    showToast(`Created "${pl.name}"`, 'success');
    onSelectPlaylist(pl.id);
  };

  const handlePlayLiked = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (likedSongs.length > 0) {
      playTrack(likedSongs[0], likedSongs);
    } else {
      onSelectLiked();
    }
  };

  const likedPreview = likedSongs
    .slice(0, 3)
    .map((s) => `${s.title} · ${s.artist}`)
    .join(' • ');

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight font-['Plus_Jakarta_Sans']">
            Your Library
          </h1>
          <p className="text-xs text-[#8F8F99] mt-1">
            {likedSongs.length} {likedSongs.length === 1 ? 'liked song' : 'liked songs'} • {playlists.length}{' '}
            {playlists.length === 1 ? 'playlist' : 'playlists'}
          </p>
        </div>

        {/* View Toggle & New Playlist */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center bg-[#121214] p-1 rounded-lg border border-[#27272A]">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'grid' ? 'bg-white text-black' : 'text-[#8F8F99] hover:text-white'
              }`}
              title="Grid View"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'list' ? 'bg-white text-black' : 'text-[#8F8F99] hover:text-white'
              }`}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-zinc-200 text-black text-xs font-bold transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>New Playlist</span>
          </button>
        </div>
      </div>

      {/* Inline Create Playlist Input (replaces old browser prompt) */}
      {isCreating && (
        <form
          onSubmit={handleCreateSubmit}
          className="flex items-center gap-3 p-4 rounded-xl bg-[#16161A] border border-white/10 max-w-md animate-in fade-in duration-150"
        >
          <input
            type="text"
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="My Playlist #1"
            className="flex-1 bg-transparent text-sm text-white placeholder-[#8F8F99] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="px-4 py-1.5 rounded-full bg-white text-black text-xs font-bold disabled:opacity-40"
          >
            Create
          </button>
          <button
            type="button"
            onClick={() => {
              setIsCreating(false);
              setNewName('');
            }}
            className="p-1 text-[#8F8F99] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </form>
      )}

      {/* Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {(['all', 'playlists', 'liked'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
              filter === cat
                ? 'bg-white text-black'
                : 'bg-[#18181C] text-[#F4F4F5] hover:bg-[#222228]'
            }`}
          >
            {cat === 'all' ? 'All' : cat === 'playlists' ? 'Playlists' : 'Liked Songs'}
          </button>
        ))}
      </div>

      {/* Featured Liked Songs Card */}
      {(filter === 'all' || filter === 'liked') && (
        <div
          onClick={onSelectLiked}
          className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#0022AA]/45 via-[#0C132E] to-[#0E0E14] border border-white/10 p-6 md:p-8 cursor-pointer shadow-xl group transition-colors hover:border-white/20"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
            <div className="space-y-3 max-w-xl">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0033FF] to-[#0A1E6E] flex items-center justify-center text-[#99FFE4] shadow-lg border border-white/10">
                <Heart className="w-5 h-5 fill-[#99FFE4]" />
              </div>

              <div>
                <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight font-['Plus_Jakarta_Sans']">
                  Liked Songs
                </h2>
                <p className="text-xs md:text-sm text-zinc-300 mt-1 line-clamp-1">
                  {likedSongs.length > 0 ? likedPreview : 'Your favorite tracks in one place.'}
                </p>
                <p className="text-xs text-[#8F8F99] mt-1">
                  {likedSongs.length} {likedSongs.length === 1 ? 'song' : 'songs'}
                </p>
              </div>
            </div>

            <button
              onClick={handlePlayLiked}
              className="w-12 h-12 rounded-full bg-white text-black shadow-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all shrink-0"
              title="Play Liked Songs"
            >
              <Play className="w-5 h-5 fill-black ml-0.5" />
            </button>
          </div>
        </div>
      )}

      {/* User Playlists */}
      {(filter === 'all' || filter === 'playlists') && (
        <div className="space-y-4">
          <h2 className="text-lg md:text-xl font-bold tracking-tight text-white font-['Plus_Jakarta_Sans']">
            Playlists
          </h2>

          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4'
                : 'space-y-2'
            }
          >
            {/* Quick Create Playlist Tile */}
            <div
              onClick={() => setIsCreating(true)}
              className={`rounded-xl border border-dashed border-[#27272A] hover:border-white/40 bg-[#101012] hover:bg-[#16161A] cursor-pointer transition-colors flex flex-col items-center justify-center text-center p-5 group ${
                viewMode === 'grid' ? 'aspect-square' : 'py-4'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-[#1C1C20] group-hover:bg-white text-[#8F8F99] group-hover:text-black flex items-center justify-center mb-2 transition-colors">
                <Plus className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-white">New Playlist</span>
            </div>

            {playlists.map((pl) => {
              const count = pl.trackCount ?? pl.tracks?.length ?? 0;
              const mosaic = pl.coverMosaic || [];
              return (
                <div
                  key={pl.id}
                  onClick={() => onSelectPlaylist(pl.id)}
                  className={
                    viewMode === 'grid'
                      ? 'group p-3 rounded-xl bg-[#121214] hover:bg-[#18181C] cursor-pointer transition-colors flex flex-col'
                      : 'flex items-center justify-between p-3 rounded-xl bg-[#121214] hover:bg-[#18181C] cursor-pointer transition-colors'
                  }
                >
                  {viewMode === 'grid' ? (
                    <>
                      <div className="relative aspect-square rounded-md overflow-hidden bg-[#18181B] mb-2.5 flex items-center justify-center shadow-md">
                        {mosaic.length >= 4 ? (
                          <div className="grid grid-cols-2 grid-rows-2 w-full h-full">
                            {mosaic.slice(0, 4).map((src, i) => (
                              <img key={i} src={src} alt="" className="w-full h-full object-cover" />
                            ))}
                          </div>
                        ) : mosaic.length > 0 ? (
                          <img
                            src={mosaic[0]}
                            alt={pl.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ListMusic className="w-10 h-10 text-[#52525B]" />
                        )}
                        <div className="absolute left-2.5 bottom-2.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center shadow-xl">
                            <Play className="w-3.5 h-3.5 fill-black ml-0.5" />
                          </div>
                        </div>
                      </div>
                      <h4 className="text-sm font-semibold text-white truncate">{pl.name}</h4>
                      <p className="text-xs text-[#8F8F99] truncate mt-0.5">
                        {count} {count === 1 ? 'song' : 'songs'}
                      </p>
                    </>
                  ) : (
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-md bg-[#18181B] overflow-hidden shrink-0 flex items-center justify-center">
                        {mosaic.length > 0 ? (
                          <img src={mosaic[0]} alt={pl.name} className="w-full h-full object-cover" />
                        ) : (
                          <ListMusic className="w-5 h-5 text-[#52525B]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">{pl.name}</div>
                        <div className="text-xs text-[#8F8F99]">
                          {count} {count === 1 ? 'song' : 'songs'}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
