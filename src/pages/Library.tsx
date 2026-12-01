import React, { useState, useRef } from 'react';
import {
  Grid,
  List,
  Heart,
  Plus,
  Download,
  Upload,
  ListMusic,
  Play,
  Sparkles,
  Clock,
  Music2,
  Check,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { dbService } from '@/services/dbService';
import { musicEngine } from '@/services/musicEngine';
import { useAudioEngine } from '@/context/AudioEngineContext';
import { useToast } from '@/components/Toast';
import type { Track } from '@/types/music';

interface LibraryProps {
  onSelectPlaylist: (playlistId: string) => void;
  onSelectLiked: () => void;
  onSelectArtist?: (artistName: string) => void;
}

const STARTER_COLLECTIONS = [
  {
    id: 'starter-late-night',
    name: 'Late Night Session',
    desc: 'Deep basslines, nocturnal acoustics, and synthwave',
    artworkUrl: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=500&auto=format&fit=crop&q=80',
    tracks: 24,
  },
  {
    id: 'starter-workout',
    name: 'Workout Beast Mode',
    desc: 'High-BPM rap, electro house, and gym motivation',
    artworkUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=500&auto=format&fit=crop&q=80',
    tracks: 30,
  },
  {
    id: 'starter-focus',
    name: 'Acoustic & Lo-Fi Focus',
    desc: 'Zero-distraction beats for deep programming and study',
    artworkUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80',
    tracks: 18,
  },
  {
    id: 'starter-classics',
    name: 'All-Time Billion Club',
    desc: 'Iconic world-class anthems with over 1B streams',
    artworkUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500&auto=format&fit=crop&q=80',
    tracks: 20,
  },
];

export const Library: React.FC<LibraryProps> = ({
  onSelectPlaylist,
  onSelectLiked,
  onSelectArtist,
}) => {
  const { user, playlists, likedSongs, createPlaylist } = useAuth();
  const { showToast } = useToast();
  const { playTrack } = useAudioEngine();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filter, setFilter] = useState<'all' | 'playlists' | 'liked' | 'mixes'>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const json = dbService.exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zunio_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Zunio library backup exported', 'success');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = dbService.importBackup(user?.uid || 'local_guest', content);
      if (res.success) {
        showToast(
          `Imported ${res.importedPlaylists} playlists & ${res.importedSongs} liked songs`,
          'success'
        );
      } else {
        showToast('Invalid backup file format', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCreate = async () => {
    const name = prompt('Enter new playlist name:');
    if (name && name.trim()) {
      const pl = await createPlaylist(name.trim());
      showToast(`Created playlist "${pl.name}"`, 'success');
      onSelectPlaylist(pl.id);
    }
  };

  const handlePlayLiked = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (likedSongs.length > 0) {
      playTrack(likedSongs[0], likedSongs);
    } else {
      onSelectLiked();
    }
  };

  // Convert liked songs snippet preview
  const likedPreview = likedSongs.slice(0, 3).map((s) => `${s.title} · ${s.artist}`).join(' • ');

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-200">
      {/* Header & Status Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#27272A]/60 pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl md:text-4xl font-black text-[#F4F4F5] tracking-tight font-['Plus_Jakarta_Sans']">
              Your Library
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0033FF]/20 border border-[#0033FF]/40 text-[#99FFE4] text-[10px] font-mono font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#99FFE4] animate-pulse" />
              <span>CLOUD SYNCED</span>
            </span>
          </div>
          <p className="text-xs text-[#8F8F99] mt-1 font-mono">
            {likedSongs.length} Liked {likedSongs.length === 1 ? 'Track' : 'Tracks'} • {playlists.length} Custom {playlists.length === 1 ? 'Playlist' : 'Playlists'} • Instant Backup
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* View Toggle */}
          <div className="flex items-center bg-[#121214] p-1 rounded-xl border border-[#27272A]">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'grid' ? 'bg-[#0033FF] text-white' : 'text-[#8F8F99] hover:text-[#F4F4F5]'
              }`}
              title="Grid View"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'list' ? 'bg-[#0033FF] text-white' : 'text-[#8F8F99] hover:text-[#F4F4F5]'
              }`}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#121214] hover:bg-[#18181C] text-xs font-semibold text-[#8F8F99] hover:text-[#F4F4F5] border border-[#27272A] transition-colors"
            title="Download JSON Backup"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#121214] hover:bg-[#18181C] text-xs font-semibold text-[#8F8F99] hover:text-[#F4F4F5] border border-[#27272A] transition-colors"
            title="Restore from JSON Backup"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Import</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImport}
            className="hidden"
          />

          <button
            onClick={handleCreate}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0033FF] hover:bg-[#1A4BFF] text-white text-xs font-bold shadow-md transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>New Playlist</span>
          </button>
        </div>
      </div>

      {/* Filter Category Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {(['all', 'playlists', 'liked', 'mixes'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-all ${
              filter === cat
                ? 'bg-[#0033FF] text-white shadow-sm'
                : 'bg-[#121214] border border-[#27272A] text-[#8F8F99] hover:text-[#F4F4F5]'
            }`}
          >
            {cat === 'all'
              ? 'All Collections'
              : cat === 'playlists'
              ? 'Your Playlists'
              : cat === 'liked'
              ? 'Liked Songs'
              : 'Curated Mixes'}
          </button>
        ))}
      </div>

      {/* FEATURED LIKED SONGS HERO CARD (Spotify-style 2-column or prominent card) */}
      {(filter === 'all' || filter === 'liked') && (
        <div
          onClick={onSelectLiked}
          className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#271249] via-[#16102A] to-[#0E0E14] border border-[#27272A] p-6 md:p-8 cursor-pointer shadow-xl group transition-colors hover:border-[#3F3F46]"
        >
          {/* Subtle Ambient Glow */}
          <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-rose-500/10 filter blur-3xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
            <div className="space-y-3 max-w-xl">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-rose-500 to-indigo-600 flex items-center justify-center text-white shadow-lg">
                <Heart className="w-6 h-6 fill-white" />
              </div>

              <div>
                <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight font-['Plus_Jakarta_Sans']">
                  Liked Songs
                </h2>
                <p className="text-xs md:text-sm text-zinc-300 mt-1 line-clamp-1">
                  {likedSongs.length > 0 ? likedPreview : 'Your personal favorite tracks in lossless 320kbps.'}
                </p>
                <p className="text-xs text-[#8F8F99] font-mono mt-1">
                  {likedSongs.length} {likedSongs.length === 1 ? 'song' : 'songs'} saved
                </p>
              </div>
            </div>

            {/* Play Button */}
            <div className="shrink-0">
              <button
                onClick={handlePlayLiked}
                className="w-12 h-12 rounded-full bg-white text-black shadow-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all"
                title="Play Liked Songs"
              >
                <Play className="w-5 h-5 fill-black ml-0.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* USER PLAYLISTS SECTION */}
      {(filter === 'all' || filter === 'playlists') && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg md:text-xl font-bold tracking-tight text-[#F4F4F5] font-['Plus_Jakarta_Sans']">
              Custom Playlists
            </h2>
          </div>

          <div className={viewMode === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4' : 'space-y-2'}>
            {/* Quick "+ Create Playlist" Card */}
            <div
              onClick={handleCreate}
              className={`rounded-xl border-2 border-dashed border-[#27272A] hover:border-[#0033FF] bg-[#101012] hover:bg-[#16161A] cursor-pointer transition-colors flex flex-col items-center justify-center text-center p-5 group ${
                viewMode === 'grid' ? 'aspect-square' : 'py-4'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-[#171717] group-hover:bg-[#0033FF] text-[#8F8F99] group-hover:text-white flex items-center justify-center mb-2 transition-colors">
                <Plus className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-[#F4F4F5]">New Playlist</span>
              <span className="text-[10px] text-[#8F8F99] mt-0.5">Click to create</span>
            </div>

            {/* User Playlists */}
            {playlists.map((pl) => (
              <div
                key={pl.id}
                onClick={() => onSelectPlaylist(pl.id)}
                className={
                  viewMode === 'grid'
                    ? 'group p-3 rounded-xl bg-[#121214] hover:bg-[#18181C] border border-transparent hover:border-[#27272A]/50 cursor-pointer transition-all flex flex-col'
                    : 'flex items-center justify-between p-3 rounded-xl bg-[#121214] hover:bg-[#18181C] border border-transparent hover:border-[#27272A]/50 cursor-pointer transition-all'
                }
              >
                {viewMode === 'grid' ? (
                  <>
                    <div className="relative aspect-square rounded-md overflow-hidden bg-[#181818] mb-2.5 flex items-center justify-center shadow-md">
                      {pl.coverMosaic && pl.coverMosaic.length > 0 ? (
                        <img
                          src={pl.coverMosaic[0]}
                          alt={pl.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ListMusic className="w-10 h-10 text-[#8F8F99]" />
                      )}
                      <div className="absolute left-2.5 bottom-2.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center shadow-xl">
                          <Play className="w-3.5 h-3.5 fill-black ml-0.5" />
                        </div>
                      </div>
                    </div>
                    <h4 className="text-sm font-semibold text-[#F4F4F5] truncate">{pl.name}</h4>
                    <p className="text-xs text-[#8F8F99] font-mono truncate mt-0.5">
                      {pl.trackCount || pl.tracks?.length || 0} tracks
                    </p>
                  </>
                ) : (
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-md bg-[#181818] overflow-hidden shrink-0 flex items-center justify-center">
                      {pl.coverMosaic && pl.coverMosaic.length > 0 ? (
                        <img src={pl.coverMosaic[0]} alt={pl.name} className="w-full h-full object-cover" />
                      ) : (
                        <ListMusic className="w-5 h-5 text-[#8F8F99]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F4F4F5] truncate">{pl.name}</div>
                      <div className="text-xs text-[#8F8F99] font-mono">
                        {pl.trackCount || pl.tracks?.length || 0} tracks
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CURATED STARTER MIXES (Fills the library with authentic starter audio collections) */}
      {(filter === 'all' || filter === 'mixes') && (
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg md:text-xl font-bold tracking-tight text-[#F4F4F5] font-['Plus_Jakarta_Sans']">
                Curated Starter Collections
              </h2>
              <p className="text-xs text-[#8F8F99] mt-0.5">
                Hand-picked mixes tuned to different acoustics and moods
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {STARTER_COLLECTIONS.map((mix) => (
              <div
                key={mix.id}
                onClick={async () => {
                  try {
                    const tracks = await musicEngine.searchTracks(mix.name, 1, 15);
                    if (tracks.length > 0) {
                      playTrack(tracks[0], tracks);
                      showToast(`Streaming "${mix.name}"`, 'success');
                    }
                  } catch {
                    showToast('Mix unavailable', 'error');
                  }
                }}
                className="group p-3 rounded-xl bg-[#121214] hover:bg-[#18181C] border border-transparent hover:border-[#27272A]/50 cursor-pointer transition-all flex flex-col"
              >
                <div className="relative aspect-square rounded-md overflow-hidden bg-[#181818] mb-2.5 shadow-md">
                  <img
                    src={mix.artworkUrl}
                    alt={mix.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute left-2.5 bottom-2.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center shadow-xl">
                      <Play className="w-3.5 h-3.5 fill-black ml-0.5" />
                    </div>
                  </div>
                </div>
                <h4 className="text-sm font-semibold text-[#F4F4F5] truncate">{mix.name}</h4>
                <p className="text-xs text-[#8F8F99] line-clamp-1 mt-0.5">{mix.desc}</p>
                <span className="text-[10px] text-[#99FFE4] font-mono mt-1">
                  {mix.tracks} tracks
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
