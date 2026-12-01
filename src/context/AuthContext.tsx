import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { UserProfile } from '@/types/user';
import type { Track, Playlist } from '@/types/music';
import { authService } from '@/services/authService';
import { dbService } from '@/services/dbService';

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  likedSongs: Track[];
  likedSongIds: Set<string>;
  playlists: Playlist[];
  signInWithGoogle: () => Promise<void>;
  signInAsGuest: () => Promise<void>;
  signOut: () => Promise<void>;
  toggleLike: (track: Track) => Promise<boolean>;
  createPlaylist: (name: string, description?: string) => Promise<Playlist>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, track: Track) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [likedSongs, setLikedSongs] = useState<Track[]>([]);
  const [likedSongIds, setLikedSongIds] = useState<Set<string>>(new Set());
  const [playlists, setPlaylists] = useState<Playlist[]>([]);

  // Auth listener
  useEffect(() => {
    const unsub = authService.onAuthStateChanged(async (firebaseUser) => {
      if (firebaseUser) {
        const profile = authService.formatUserProfile(firebaseUser);
        setUser(profile);
        if (profile) {
          dbService.syncUserProfile(profile);
        }
      } else {
        // Automatically start guest session so playback works within 1 second!
        const guestUser = await authService.signInAsGuest();
        const guestProfile = authService.formatUserProfile(guestUser);
        setUser(guestProfile);
      }
      setIsLoading(false);
    });

    return () => unsub();
  }, []);

  // Subscriptions to Liked Songs and Playlists
  useEffect(() => {
    const uid = user?.uid || 'local_guest';
    const unsubLikes = dbService.subscribeLikedSongs(uid, (songs) => {
      setLikedSongs(songs);
      setLikedSongIds(new Set(songs.map((s) => s.id)));
    });

    const unsubPlaylists = dbService.subscribePlaylists(uid, (list) => {
      setPlaylists(list);
    });

    return () => {
      unsubLikes();
      unsubPlaylists();
    };
  }, [user?.uid]);

  const signInWithGoogle = useCallback(async () => {
    setIsLoading(true);
    try {
      const gUser = await authService.signInWithGoogle();
      const profile = authService.formatUserProfile(gUser);
      setUser(profile);
      if (profile) await dbService.syncUserProfile(profile);
    } catch (e) {
      console.warn('[Zunio Auth] Google sign-in failed or cancelled:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signInAsGuest = useCallback(async () => {
    setIsLoading(true);
    try {
      const gUser = await authService.signInAsGuest();
      const profile = authService.formatUserProfile(gUser);
      setUser(profile);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await authService.signOut();
    const guestUser = await authService.signInAsGuest();
    setUser(authService.formatUserProfile(guestUser));
  }, []);

  const toggleLike = useCallback(
    async (track: Track): Promise<boolean> => {
      const uid = user?.uid || 'local_guest';
      const isCurrentlyLiked = likedSongIds.has(track.id);
      
      // Optimistic update for both IDs and track list (0ms UI update without refresh)
      setLikedSongIds((prev) => {
        const next = new Set(prev);
        if (isCurrentlyLiked) next.delete(track.id);
        else next.add(track.id);
        return next;
      });
      setLikedSongs((prev) => {
        if (isCurrentlyLiked) {
          return prev.filter((t) => t.id !== track.id);
        }
        return [{ ...track, addedAt: new Date().toISOString() }, ...prev.filter((t) => t.id !== track.id)];
      });

      return await dbService.toggleLikeTrack(uid, track, isCurrentlyLiked);
    },
    [user?.uid, likedSongIds]
  );

  const createPlaylist = useCallback(
    async (name: string, description?: string): Promise<Playlist> => {
      const uid = user?.uid || 'local_guest';
      const newPlaylist: Playlist = {
        id: `pl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name,
        description: description || '',
        coverMosaic: [],
        trackCount: 0,
        isPublic: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        tracks: [],
      };
      // Instant state update
      setPlaylists((prev) => [newPlaylist, ...prev]);
      await dbService.savePlaylist(uid, newPlaylist);
      return newPlaylist;
    },
    [user?.uid]
  );

  const deletePlaylist = useCallback(
    async (playlistId: string) => {
      const uid = user?.uid || 'local_guest';
      setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      await dbService.deletePlaylist(uid, playlistId);
    },
    [user?.uid]
  );

  const addTrackToPlaylist = useCallback(
    async (playlistId: string, track: Track) => {
      const uid = user?.uid || 'local_guest';
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          const existing = pl.tracks || [];
          if (existing.some((t) => t.id === track.id)) return pl;
          const nextTracks = [...existing, { ...track, addedAt: new Date().toISOString() }];
          const covers = Array.from(
            new Set(nextTracks.map((t) => t.artworkUrl).filter(Boolean))
          ).slice(0, 4) as string[];
          return {
            ...pl,
            tracks: nextTracks,
            trackCount: nextTracks.length,
            coverMosaic: covers,
            updatedAt: new Date().toISOString(),
          };
        })
      );
      await dbService.addTrackToPlaylist(uid, playlistId, track);
    },
    [user?.uid]
  );

  const removeTrackFromPlaylist = useCallback(
    async (playlistId: string, trackId: string) => {
      const uid = user?.uid || 'local_guest';
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          const nextTracks = (pl.tracks || []).filter((t) => t.id !== trackId);
          const covers = Array.from(
            new Set(nextTracks.map((t) => t.artworkUrl).filter(Boolean))
          ).slice(0, 4) as string[];
          return {
            ...pl,
            tracks: nextTracks,
            trackCount: nextTracks.length,
            coverMosaic: covers,
            updatedAt: new Date().toISOString(),
          };
        })
      );
      await dbService.removeTrackFromPlaylist(uid, playlistId, trackId);
    },
    [user?.uid]
  );

  const value: AuthContextValue = {
    user,
    isLoading,
    likedSongs,
    likedSongIds,
    playlists,
    signInWithGoogle,
    signInAsGuest,
    signOut,
    toggleLike,
    createPlaylist,
    deletePlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
