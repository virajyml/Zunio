import React, { useState } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { PlayerBar } from '@/components/PlayerBar';
import { QueueDrawer } from '@/components/QueueDrawer';
import { FullscreenPlayer } from '@/components/FullscreenPlayer';
import { MobileNav } from '@/components/MobileNav';
import { Home } from '@/pages/Home';
import { Search } from '@/pages/Search';
import { Library } from '@/pages/Library';
import { LikedSongs } from '@/pages/LikedSongs';
import { PlaylistDetail } from '@/pages/PlaylistDetail';
import { ArtistDetail } from '@/pages/ArtistDetail';
import { AlbumDetail } from '@/pages/AlbumDetail';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<'home' | 'search' | 'library' | 'liked' | 'playlist' | 'artist' | 'album'>('home');
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [activeArtistName, setActiveArtistName] = useState<string>('The Weeknd');
  const [activeAlbumId, setActiveAlbumId] = useState<string | null>(null);
  const [searchInitialQuery, setSearchInitialQuery] = useState<string>('');
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [isLyricsOpen, setIsLyricsOpen] = useState(false);
  const [drawerDefaultTab, setDrawerDefaultTab] = useState<'queue' | 'lyrics'>('queue');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Keyboard shortcut: Cmd/Ctrl+K or '/' focuses search
  useKeyboardShortcuts(() => {
    setCurrentTab('search');
  });

  const handleSelectTab = (tab: string, meta?: any) => {
    if (tab === 'playlist' && meta?.playlistId) {
      setActivePlaylistId(meta.playlistId);
      setCurrentTab('playlist');
    } else if (tab === 'artist' && meta?.artistName) {
      setActiveArtistName(meta.artistName);
      setCurrentTab('artist');
    } else {
      setCurrentTab(tab as any);
    }
  };

  const handleSelectArtist = (artistName: string) => {
    setActiveArtistName(artistName);
    setCurrentTab('artist');
  };

  const handleSelectAlbum = (albumId: string) => {
    setActiveAlbumId(albumId);
    setCurrentTab('album');
  };

  const handleSelectGenre = (genreName: string) => {
    setSearchInitialQuery(genreName);
    setCurrentTab('search');
  };

  const handleToggleQueue = () => {
    if (isQueueOpen && drawerDefaultTab === 'queue') {
      setIsQueueOpen(false);
    } else {
      setDrawerDefaultTab('queue');
      setIsQueueOpen(true);
    }
  };

  const handleToggleLyrics = () => {
    if (isQueueOpen && drawerDefaultTab === 'lyrics') {
      setIsQueueOpen(false);
    } else {
      setDrawerDefaultTab('lyrics');
      setIsQueueOpen(true);
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#09090B] text-[#F4F4F5] font-['Plus_Jakarta_Sans'] antialiased">
      {/* 1. Left Sidebar (Fixed 240px, desktop) */}
      <div className="hidden md:block">
        <Sidebar
          currentTab={currentTab}
          onSelectTab={handleSelectTab}
        />
      </div>

      {/* 2. Main Fluid Viewport (Scrollable, padded for player bar + mobile mini-player) */}
      <main className="flex-1 overflow-y-auto pb-36 md:pb-24 bg-[#09090B]">
        {currentTab === 'home' && (
          <Home
            onSelectArtist={handleSelectArtist}
            onSelectGenre={handleSelectGenre}
            onShowAll={(shelf) => {
              setSearchInitialQuery(shelf.title);
              setCurrentTab('search');
            }}
          />
        )}
        {currentTab === 'search' && (
          <Search
            initialQuery={searchInitialQuery}
            onSelectArtist={handleSelectArtist}
            onSelectAlbum={handleSelectAlbum}
          />
        )}
        {currentTab === 'library' && (
          <Library
            onSelectPlaylist={(plId) => handleSelectTab('playlist', { playlistId: plId })}
            onSelectLiked={() => handleSelectTab('liked')}
          />
        )}
        {currentTab === 'liked' && (
          <LikedSongs onSelectArtist={handleSelectArtist} />
        )}
        {currentTab === 'playlist' && activePlaylistId && (
          <PlaylistDetail
            playlistId={activePlaylistId}
            onNavigateBack={() => setCurrentTab('library')}
            onSelectArtist={handleSelectArtist}
          />
        )}
        {currentTab === 'artist' && activeArtistName && (
          <ArtistDetail
            artistName={activeArtistName}
            onSelectArtist={handleSelectArtist}
            onSelectAlbum={handleSelectAlbum}
            onNavigateBack={() => setCurrentTab('home')}
          />
        )}
        {currentTab === 'album' && activeAlbumId && (
          <AlbumDetail
            albumId={activeAlbumId}
            onSelectArtist={handleSelectArtist}
            onSelectAlbum={handleSelectAlbum}
            onNavigateBack={() => setCurrentTab('artist')}
          />
        )}
      </main>

      {/* 3. Persistent Bottom Player Bar (84px fixed, desktop) */}
      <div className="hidden md:block">
        <PlayerBar
          onToggleQueue={handleToggleQueue}
          onToggleLyrics={handleToggleLyrics}
          onToggleFullscreen={() => setIsFullscreen(true)}
          isQueueOpen={isQueueOpen && drawerDefaultTab === 'queue'}
          isLyricsOpen={isQueueOpen && drawerDefaultTab === 'lyrics'}
          onSelectArtist={handleSelectArtist}
        />
      </div>

      {/* 4. Slide-Over Queue & Synced Lyrics Drawer */}
      <QueueDrawer
        isOpen={isQueueOpen}
        onClose={() => setIsQueueOpen(false)}
        defaultTab={drawerDefaultTab}
      />

      {/* 5. Fullscreen Immersive Stage */}
      <FullscreenPlayer
        isOpen={isFullscreen}
        onClose={() => setIsFullscreen(false)}
        onSelectArtist={handleSelectArtist}
        onOpenQueue={() => {
          setDrawerDefaultTab('queue');
          setIsQueueOpen(true);
        }}
      />

      {/* 6. Mobile Experience (< 768px) */}
      <MobileNav
        currentTab={currentTab}
        onSelectTab={(tab) => handleSelectTab(tab)}
        onOpenFullscreen={() => setIsFullscreen(true)}
      />
    </div>
  );
};
