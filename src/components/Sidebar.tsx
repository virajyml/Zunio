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
    <aside className="w-60 h-[calc(100vh-72px)] flex flex-col bg-[#141416]/85 backdrop-blur-2xl border-r border-white/[0.08] select-none shrink-0 z-30">
      {/* Brand Header */}
      <div className="px-5 pt-5 pb-4 flex items-center justify-between">
        <div
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          {/* Apple Music-inspired Crimson Acoustic Mark */}
          <div className="w-8 h-8 rounded-lg bg-[#FA243C] flex items-center justify-center p-1.5 shadow-sm">
            <svg viewBox="0 0 120 120" className="w-full h-full" fill="none">
              <rect x="18" y="24" width="84" height="10" rx="5" fill="#FFFFFF" />
              <rect x="74" y="42" width="8" height="18" rx="4" fill="#FFFFFF" fillOpacity="0.9" />
              <rect x="56" y="50" width="8" height="24" rx="4" fill="#FFFFFF" />
              <rect x="38" y="60" width="8" height="18" rx="4" fill="#FFFFFF" fillOpacity="0.9" />
              <rect x="18" y="88" width="84" height="10" rx="5" fill="#FFFFFF" />
              <path d="M84 28 L36 92" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
            </svg>
          </div>
          <span className="font-bold text-xl tracking-tight text-white font-['Plus_Jakarta_Sans']">
            Zunio
          </span>
        </div>
      </div>

      {/* Primary Navigation (Apple Music Sectioned Sidebar) */}
      <nav className="px-3 space-y-5">
        <div className="space-y-0.5">
          <div className="px-3 pb-1 text-[11px] font-semibold text-[#8E8E93] tracking-wide">
            Apple Music Style
          </div>
          <button
            onClick={() => onSelectTab('home')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-colors ${
              currentTab === 'home'
                ? 'bg-white/[0.1] text-white font-semibold'
                : 'text-[#EBEBF5]/75 hover:text-white hover:bg-white/[0.05] font-medium'
            }`}
          >
            <Home className={`w-4 h-4 ${currentTab === 'home' ? 'text-[#FA243C]' : 'text-[#FA243C]/85'}`} />
            <span>Home</span>
          </button>

          <button
            onClick={() => onSelectTab('search')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-colors ${
              currentTab === 'search'
                ? 'bg-white/[0.1] text-white font-semibold'
                : 'text-[#EBEBF5]/75 hover:text-white hover:bg-white/[0.05] font-medium'
            }`}
          >
            <Search className={`w-4 h-4 ${currentTab === 'search' ? 'text-[#FA243C]' : 'text-[#FA243C]/85'}`} />
            <span>Browse & Search</span>
            <span className="ml-auto text-[10px] text-[#8E8E93] border border-white/10 rounded px-1.5 py-0.5 font-mono">
              /
            </span>
          </button>
        </div>

        <div className="space-y-0.5">
          <div className="px-3 pb-1 text-[11px] font-semibold text-[#8E8E93] tracking-wide">
            Library
          </div>
          <button
            onClick={() => onSelectTab('library')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-colors ${
              currentTab === 'library'
                ? 'bg-white/[0.1] text-white font-semibold'
                : 'text-[#EBEBF5]/75 hover:text-white hover:bg-white/[0.05] font-medium'
            }`}
          >
            <Library className={`w-4 h-4 ${currentTab === 'library' ? 'text-[#FA243C]' : 'text-[#FA243C]/85'}`} />
            <span>All Playlists</span>
          </button>

          <button
            onClick={() => onSelectTab('liked')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13px] transition-colors ${
              currentTab === 'liked'
                ? 'bg-white/[0.1] text-white font-semibold'
                : 'text-[#EBEBF5]/75 hover:text-white hover:bg-white/[0.05] font-medium'
            }`}
          >
            <div className="flex items-center gap-3">
              <Heart className="w-4 h-4 text-[#FA243C] fill-[#FA243C]" />
              <span>Liked Songs</span>
            </div>
            {likedSongs.length > 0 && (
              <span className="text-xs text-[#8E8E93] tabular-nums">
                {likedSongs.length}
              </span>
            )}
          </button>
        </div>
      </nav>

      {/* Playlists Section */}
      <div className="mt-5 px-5 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-[#8E8E93] tracking-wide">
          Playlists
        </span>
        <button
          onClick={() => setIsCreating(true)}
          title="Create Playlist"
          className="p-1 rounded-md text-[#8E8E93] hover:text-[#FA243C] hover:bg-white/[0.06] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* New Playlist Input */}
      {isCreating && (
        <form onSubmit={handleCreatePlaylist} className="px-3 mt-2">
          <div className="flex items-center gap-1.5 bg-white/[0.06] border border-white/15 rounded-lg p-1.5">
            <input
              type="text"
              autoFocus
              placeholder="Playlist name..."
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              className="w-full bg-transparent text-xs text-white placeholder-[#8E8E93] focus:outline-none px-1"
            />
            <button
              type="submit"
              className="p-1 rounded bg-[#FA243C] text-white hover:bg-[#e01b33] transition-colors"
            >
              <Check className="w-3 h-3" />
            </button>
          </div>
        </form>
      )}

      {/* Playlist List */}
      <div className="flex-1 overflow-y-auto px-3 mt-1.5 space-y-0.5 min-h-0">
        {playlists.length === 0 ? (
          <div className="px-3 py-5 text-xs text-[#8E8E93]">
            No playlists yet
          </div>
        ) : (
          playlists.map((pl) => (
            <button
              key={pl.id}
              onClick={() => onSelectTab('playlist', { playlistId: pl.id })}
              className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[13px] truncate transition-colors text-left text-[#EBEBF5]/75 hover:text-white hover:bg-white/[0.05]"
            >
              <ListMusic className="w-3.5 h-3.5 shrink-0 text-[#8E8E93]" />
              <span className="truncate">{pl.name}</span>
            </button>
          ))
        )}
      </div>

      {/* User Profile Pill */}
      <div className="p-3 border-t border-white/[0.08]">
        <div className="flex items-center justify-between p-2 rounded-xl bg-white/[0.04]">
          <div className="flex items-center gap-2.5 min-w-0">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt="Avatar"
                className="w-7 h-7 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-[#FA243C]/20 flex items-center justify-center text-[10px] font-bold text-[#FA243C] shrink-0">
                {user?.displayName ? user.displayName.slice(0, 2).toUpperCase() : 'GL'}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {user?.displayName || 'Guest Listener'}
              </div>
              <div className="text-[10px] text-[#8E8E93]">
                {user?.isAnonymous ? 'Local Guest' : 'Signed In'}
              </div>
            </div>
          </div>

          {user?.isAnonymous ? (
            <button
              onClick={signInWithGoogle}
              title="Sign in with Google"
              className="p-1.5 rounded-lg text-[#FA243C] hover:bg-white/[0.08] transition-colors shrink-0"
            >
              <LogIn className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={signOut}
              title="Sign Out"
              className="p-1.5 rounded-lg text-[#8E8E93] hover:text-white hover:bg-white/[0.08] transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
