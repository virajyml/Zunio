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
      {/* Brand Header */}
      <div className="p-5 flex items-center justify-between border-b border-[#27272A]/50">
        <div
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          {/* Custom Zunio Geometric Acoustic Logo with Cobalt & Mint */}
          <div className="w-9 h-9 rounded-xl bg-[#101010] border border-[#27272A] flex items-center justify-center p-1.5 shadow-sm group-hover:border-[#0033FF] transition-all">
            <svg viewBox="0 0 120 120" className="w-full h-full" fill="none">
              <rect x="15" y="20" width="90" height="9" rx="4.5" fill="#0033FF" />
              <rect x="75" y="38" width="8" height="18" rx="4" fill="#99FFE4" />
              <rect x="56" y="48" width="8" height="24" rx="4" fill="#0033FF" />
              <rect x="37" y="58" width="8" height="20" rx="4" fill="#99FFE4" />
              <rect x="15" y="91" width="90" height="9" rx="4.5" fill="#0033FF" />
              <path d="M85 24 L35 95" stroke="#0033FF" strokeWidth="6" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <span className="font-black text-2xl tracking-tighter text-[#F4F4F5] group-hover:text-white transition-colors font-['Plus_Jakarta_Sans']">
              Zunio
            </span>
          </div>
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
            <Heart className="w-4 h-4 text-rose-500 fill-rose-500/30" />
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
