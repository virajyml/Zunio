import React, { useState } from 'react';
import {
  Home,
  Search,
  Library,
  Heart,
  Plus,
  LogOut,
  LogIn,
  ListMusic,
  Check,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from './Toast';

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string, meta?: any) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab }) => {
  const { user, playlists, likedSongs, signInWithGoogle, signOut, createPlaylist } = useAuth();
  const { showToast } = useToast();
  const [isCreating, setIsCreating] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    try {
      const pl = await createPlaylist(newPlaylistName.trim());
      setNewPlaylistName('');
      setIsCreating(false);
      showToast(`Playlist "${pl.name}" created`, 'success');
      onSelectTab('playlist', { playlistId: pl.id });
    } catch {
      showToast('Failed to create playlist', 'error');
    }
  };

  return (
    <aside className="w-60 h-[calc(100vh-72px)] flex flex-col bg-[#09090B] border-r border-[#27272A] select-none shrink-0 z-30">
      {/* Brand Header (Clox Logo matching user's brand mark) */}
      <div className="px-5 py-4 flex items-center justify-between border-b border-[#27272A]/50">
        <div
          onClick={() => onSelectTab('home')}
          className="flex flex-col items-start cursor-pointer group"
        >
          <svg viewBox="0 0 210 62" className="h-9 w-auto" fill="none">
            <mask id="sidebar-clox-wave">
              <rect width="210" height="62" fill="white" />
              <path d="M4 52 Q36 42 68 48 T136 45 T198 50 L210 47 L210 62 L4 62 Z" fill="black" />
            </mask>
            <text
              x="2"
              y="48"
              fill="#F4F4F5"
              fontFamily="'Plus Jakarta Sans', Inter, sans-serif"
              fontWeight="900"
              fontSize="50"
              letterSpacing="-2.5"
              mask="url(#sidebar-clox-wave)"
            >CLOX</text>
            <circle cx="15" cy="14" r="6" fill="#0033FF" />
          </svg>
          <span className="text-[9px] font-semibold tracking-[0.22em] text-[#8F8F99] group-hover:text-[#F4F4F5] transition-colors mt-0.5 pl-0.5">
            NO ADS JUST MUSIC
          </span>
        </div>
      </div>

      {/* Primary Navigation */}
      <nav className="p-3 space-y-1">
        <button
          onClick={() => onSelectTab('home')}
          className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
            currentTab === 'home'
              ? 'bg-[#0033FF] text-white font-semibold shadow-md shadow-[#0033FF]/20'
              : 'text-[#8F8F99] hover:text-[#F4F4F5] hover:bg-[#101010]'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>Discover</span>
        </button>

        <button
          onClick={() => onSelectTab('search')}
          className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
            currentTab === 'search'
              ? 'bg-[#0033FF] text-white font-semibold shadow-md shadow-[#0033FF]/20'
              : 'text-[#8F8F99] hover:text-[#F4F4F5] hover:bg-[#101010]'
          }`}
        >
          <Search className="w-4 h-4" />
          <span>Search</span>
          <span className="ml-auto text-[10px] text-[#8F8F99] border border-[#27272A] rounded px-1.5 py-0.5 font-mono">
            /
          </span>
        </button>

        <button
          onClick={() => onSelectTab('library')}
          className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
            currentTab === 'library'
              ? 'bg-[#0033FF] text-white font-semibold shadow-md shadow-[#0033FF]/20'
              : 'text-[#8F8F99] hover:text-[#F4F4F5] hover:bg-[#101010]'
          }`}
        >
          <Library className="w-4 h-4" />
          <span>Your Library</span>
        </button>

        <button
          onClick={() => onSelectTab('liked')}
          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
            currentTab === 'liked'
              ? 'bg-[#0033FF] text-white font-semibold shadow-md shadow-[#0033FF]/20'
              : 'text-[#8F8F99] hover:text-[#F4F4F5] hover:bg-[#101010]'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <Heart className="w-4 h-4 text-[#99FFE4] fill-[#99FFE4]/25" />
            <span>Liked Songs</span>
          </div>
          {likedSongs.length > 0 && (
            <span className="text-xs text-[#8F8F99] font-mono">
              {likedSongs.length}
            </span>
          )}
        </button>
      </nav>

      {/* Playlists Section */}
      <div className="mt-4 px-4 flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#8F8F99]">
          Playlists
        </span>
        <button
          onClick={() => setIsCreating(true)}
          title="Create Playlist"
          className="p-1 rounded-md text-[#8F8F99] hover:text-[#99FFE4] hover:bg-[#101010] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* New Playlist Input */}
      {isCreating && (
        <form onSubmit={handleCreatePlaylist} className="px-3 mt-2">
          <div className="flex items-center gap-1.5 bg-[#101010] border border-[#0033FF]/60 rounded-lg p-1.5">
            <input
              type="text"
              autoFocus
              placeholder="Playlist name..."
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              className="w-full bg-transparent text-xs text-[#F4F4F5] placeholder-[#8F8F99] focus:outline-none px-1"
            />
            <button
              type="submit"
              className="p-1 rounded bg-[#0033FF] text-white hover:bg-[#1A4BFF] transition-colors"
            >
              <Check className="w-3 h-3" />
            </button>
          </div>
        </form>
      )}

      {/* Playlist List */}
      <div className="flex-1 overflow-y-auto px-3 mt-2 space-y-0.5 min-h-0">
        {playlists.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-[#8F8F99]">
            No playlists yet. Create one above!
          </div>
        ) : (
          playlists.map((pl) => (
            <button
              key={pl.id}
              onClick={() => onSelectTab('playlist', { playlistId: pl.id })}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs truncate transition-colors text-left ${
                currentTab === 'playlist' && (currentTab as any)?.meta?.playlistId === pl.id
                  ? 'bg-[#171717] text-[#F4F4F5] font-medium border border-[#27272A]'
                  : 'text-[#8F8F99] hover:text-[#F4F4F5] hover:bg-[#101010]'
              }`}
            >
              <ListMusic className="w-3.5 h-3.5 shrink-0 text-[#8F8F99]" />
              <span className="truncate">{pl.name}</span>
            </button>
          ))
        )}
      </div>

      {/* Sync Status & User Profile Pill */}
      <div className="p-3 border-t border-[#27272A] bg-[#09090B]">
        <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#101010] border border-[#27272A]">
          <div className="flex items-center gap-2.5 min-w-0">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt="Avatar"
                className="w-7 h-7 rounded-full object-cover border border-[#27272A] shrink-0"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-[#171717] border border-[#27272A] flex items-center justify-center text-[10px] font-bold text-[#99FFE4] shrink-0">
                {user?.displayName ? user.displayName.slice(0, 2).toUpperCase() : 'GL'}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#F4F4F5] truncate">
                {user?.displayName || 'Guest Listener'}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-[#8F8F99]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#99FFE4] animate-pulse" />
                <span>{user?.isAnonymous ? 'Local Guest' : 'Cloud Synced'}</span>
              </div>
            </div>
          </div>

          {user?.isAnonymous ? (
            <button
              onClick={signInWithGoogle}
              title="Sign in with Google to sync across devices"
              className="p-1.5 rounded-lg text-[#0033FF] hover:text-[#99FFE4] hover:bg-[#171717] transition-colors shrink-0"
            >
              <LogIn className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={signOut}
              title="Sign Out"
              className="p-1.5 rounded-lg text-[#8F8F99] hover:text-[#F4F4F5] hover:bg-[#171717] transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
