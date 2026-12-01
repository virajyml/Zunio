import {
  doc,
  setDoc,
  deleteDoc,
  collection,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
  getDocs,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { storage } from '@/utils/storage';
import type { Track, Playlist, HistoryEntry } from '@/types/music';
import type { UserProfile, UserPreferences } from '@/types/user';

export const dbService = {
  /**
   * Sync user profile to Firestore
   */
  async syncUserProfile(profile: UserProfile): Promise<void> {
    if (!db || !profile.uid || profile.uid.startsWith('local_guest')) return;
    try {
      const userRef = doc(db, 'users', profile.uid);
      await setDoc(
        userRef,
        {
          displayName: profile.displayName,
          email: profile.email,
          photoURL: profile.photoURL,
          preferences: profile.preferences,
          lastActive: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('[Zunio DB] Error syncing profile:', err);
    }
  },

  /**
   * Save user preferences
   */
  async savePreferences(uid: string, prefs: UserPreferences): Promise<void> {
    storage.set('preferences', prefs);
    if (!db || !uid || uid.startsWith('local_guest')) return;
    try {
      const userRef = doc(db, 'users', uid);
      await setDoc(userRef, { preferences: prefs }, { merge: true });
    } catch (err) {
      console.warn('[Zunio DB] Error saving preferences:', err);
    }
  },

  // ==================== LIKED SONGS ====================

  /**
   * Toggle Like status for a track (Optimistic + Firestore)
   */
  async toggleLikeTrack(uid: string, track: Track, isCurrentlyLiked: boolean): Promise<boolean> {
    const nextState = !isCurrentlyLiked;
    // Optimistic local update
    const localLiked = storage.get<Record<string, Track>>('liked_songs', {});
    if (nextState) {
      localLiked[track.id] = { ...track, addedAt: new Date().toISOString() };
    } else {
      delete localLiked[track.id];
    }
    storage.set('liked_songs', localLiked);

    if (!db || !uid || uid.startsWith('local_guest')) return nextState;

    try {
      const songRef = doc(db, 'users', uid, 'likedSongs', track.id);
      if (nextState) {
        await setDoc(songRef, {
          trackId: track.id,
          title: track.title,
          artist: track.artist,
          album: track.album,
          duration: track.duration,
          artworkUrl: track.artworkUrl,
          streamUrls: track.streamUrls || null,
          directStreamUrl: track.directStreamUrl || null,
          streamSource: track.streamSource || 'zunio-stream',
          addedAt: serverTimestamp(),
        });
      } else {
        await deleteDoc(songRef);
      }
    } catch (err) {
      console.warn('[Zunio DB] Error persisting liked song:', err);
    }
    return nextState;
  },

  /**
   * Subscribe to Liked Songs (Real-time onSnapshot)
   */
  subscribeLikedSongs(uid: string, callback: (songs: Track[]) => void): Unsubscribe {
    // Initial emission from local storage for 0ms UI load
    const local = Object.values(storage.get<Record<string, Track>>('liked_songs', {}));
    callback(local);

    if (!db || !uid || uid.startsWith('local_guest')) {
      return () => {};
    }

    try {
      const q = query(
        collection(db, 'users', uid, 'likedSongs'),
        orderBy('addedAt', 'desc')
      );
      return onSnapshot(
        q,
        (snapshot) => {
          const songs: Track[] = snapshot.docs.map((d) => {
            const data = d.data();
            return {
              id: data.trackId || d.id,
              title: data.title,
              artist: data.artist,
              album: data.album,
              duration: data.duration,
              artworkUrl: data.artworkUrl,
              streamUrls: data.streamUrls,
              directStreamUrl: data.directStreamUrl,
              streamSource: data.streamSource,
              addedAt: data.addedAt?.toDate ? data.addedAt.toDate().toISOString() : data.addedAt,
            };
          });

          // Sync into localStorage cache
          const map: Record<string, Track> = {};
          songs.forEach((s) => (map[s.id] = s));
          storage.set('liked_songs', map);
          callback(songs);
        },
        (error) => {
          console.warn('[Zunio DB] Liked songs snapshot error, falling back to local:', error);
          callback(local);
        }
      );
    } catch (e) {
      console.warn('[Zunio DB] Failed to subscribe to liked songs:', e);
      return () => {};
    }
  },

  // ==================== PLAYLISTS ====================

  /**
   * Create or update a custom playlist
   */
  async savePlaylist(uid: string, playlist: Playlist): Promise<void> {
    const local = storage.get<Record<string, Playlist>>('playlists', {});
    local[playlist.id] = playlist;
    storage.set('playlists', local);

    if (!db || !uid || uid.startsWith('local_guest')) return;

    try {
      const pRef = doc(db, 'users', uid, 'playlists', playlist.id);
      await setDoc(pRef, {
        name: playlist.name,
        description: playlist.description || '',
        coverMosaic: playlist.coverMosaic || [],
        trackCount: playlist.trackCount || (playlist.tracks?.length || 0),
        isPublic: Boolean(playlist.isPublic),
        createdAt: playlist.createdAt || new Date().toISOString(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('[Zunio DB] Error saving playlist:', err);
    }
  },

  /**
   * Delete a custom playlist
   */
  async deletePlaylist(uid: string, playlistId: string): Promise<void> {
    const local = storage.get<Record<string, Playlist>>('playlists', {});
    delete local[playlistId];
    storage.set('playlists', local);

    if (!db || !uid || uid.startsWith('local_guest')) return;

    try {
      const pRef = doc(db, 'users', uid, 'playlists', playlistId);
      await deleteDoc(pRef);
    } catch (err) {
      console.warn('[Zunio DB] Error deleting playlist:', err);
    }
  },

  /**
   * Add a track to a playlist
   */
  async addTrackToPlaylist(uid: string, playlistId: string, track: Track): Promise<void> {
    const local = storage.get<Record<string, Playlist>>('playlists', {});
    const target = local[playlistId];
    if (target) {
      const existing = target.tracks || [];
      if (!existing.some((t) => t.id === track.id)) {
        target.tracks = [...existing, track];
        target.trackCount = target.tracks.length;
        if (!target.coverMosaic) target.coverMosaic = [];
        if (target.coverMosaic.length < 4 && track.artworkUrl) {
          target.coverMosaic.push(track.artworkUrl);
        }
        storage.set('playlists', local);
      }
    }

    if (!db || !uid || uid.startsWith('local_guest')) return;

    try {
      const tRef = doc(db, 'users', uid, 'playlists', playlistId, 'tracks', track.id);
      await setDoc(tRef, {
        ...track,
        position: Date.now(),
        addedAt: serverTimestamp(),
      });
      // update count on parent
      const pRef = doc(db, 'users', uid, 'playlists', playlistId);
      await setDoc(pRef, { trackCount: target?.trackCount || 1, updatedAt: serverTimestamp() }, { merge: true });
    } catch (err) {
      console.warn('[Zunio DB] Error adding track to playlist:', err);
    }
  },

  /**
   * Remove a track from a playlist
   */
  async removeTrackFromPlaylist(uid: string, playlistId: string, trackId: string): Promise<void> {
    const local = storage.get<Record<string, Playlist>>('playlists', {});
    const target = local[playlistId];
    if (target && target.tracks) {
      target.tracks = target.tracks.filter((t) => t.id !== trackId);
      target.trackCount = target.tracks.length;
      storage.set('playlists', local);
    }

    if (!db || !uid || uid.startsWith('local_guest')) return;

    try {
      const tRef = doc(db, 'users', uid, 'playlists', playlistId, 'tracks', trackId);
      await deleteDoc(tRef);
      const pRef = doc(db, 'users', uid, 'playlists', playlistId);
      await setDoc(pRef, { trackCount: target?.trackCount || 0, updatedAt: serverTimestamp() }, { merge: true });
    } catch (err) {
      console.warn('[Zunio DB] Error removing track from playlist:', err);
    }
  },

  /**
   * Subscribe to User Playlists
   */
  subscribePlaylists(uid: string, callback: (playlists: Playlist[]) => void): Unsubscribe {
    const local = Object.values(storage.get<Record<string, Playlist>>('playlists', {}));
    callback(local);

    if (!db || !uid || uid.startsWith('local_guest')) {
      return () => {};
    }

    try {
      const q = query(
        collection(db, 'users', uid, 'playlists'),
        orderBy('updatedAt', 'desc')
      );
      return onSnapshot(
        q,
        (snapshot) => {
          const list: Playlist[] = snapshot.docs.map((d) => {
            const data = d.data();
            const cached = local.find((p) => p.id === d.id);
            return {
              id: d.id,
              name: data.name,
              description: data.description,
              coverMosaic: data.coverMosaic,
              trackCount: data.trackCount || 0,
              isPublic: Boolean(data.isPublic),
              createdAt: data.createdAt,
              updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : data.updatedAt,
              tracks: cached?.tracks || [],
            };
          });
          const map: Record<string, Playlist> = {};
          list.forEach((p) => (map[p.id] = p));
          storage.set('playlists', map);
          callback(list);
        },
        (error) => {
          console.warn('[Zunio DB] Playlists snapshot error, using local fallback:', error);
          callback(local);
        }
      );
    } catch (e) {
      console.warn('[Zunio DB] Failed to subscribe to playlists:', e);
      return () => {};
    }
  },

  // ==================== LISTENING HISTORY ====================

  /**
   * Record played track in history (capped at last 100 plays)
   */
  async recordPlay(uid: string, track: Track): Promise<void> {
    const local = storage.get<HistoryEntry[]>('history', []);
    const entryId = `${track.id}_${Date.now()}`;
    const newEntry: HistoryEntry = {
      id: entryId,
      track,
      playedAt: new Date().toISOString(),
    };

    // Prepend and cap at 100
    const updated = [newEntry, ...local.filter((e) => e.track.id !== track.id)].slice(0, 100);
    storage.set('history', updated);

    if (!db || !uid || uid.startsWith('local_guest')) return;

    try {
      const hRef = doc(db, 'users', uid, 'history', entryId);
      await setDoc(hRef, {
        trackId: track.id,
        title: track.title,
        artist: track.artist,
        album: track.album,
        duration: track.duration,
        artworkUrl: track.artworkUrl,
        streamUrls: track.streamUrls || null,
        playedAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('[Zunio DB] Error recording history:', err);
    }
  },

  /**
   * Subscribe to Listening History
   */
  subscribeHistory(uid: string, callback: (history: HistoryEntry[]) => void): Unsubscribe {
    const local = storage.get<HistoryEntry[]>('history', []);
    callback(local);

    if (!db || !uid || uid.startsWith('local_guest')) return () => {};

    try {
      const q = query(
        collection(db, 'users', uid, 'history'),
        orderBy('playedAt', 'desc'),
        limit(100)
      );
      return onSnapshot(
        q,
        (snapshot) => {
          const entries: HistoryEntry[] = snapshot.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              track: {
                id: data.trackId || d.id,
                title: data.title,
                artist: data.artist,
                album: data.album,
                duration: data.duration,
                artworkUrl: data.artworkUrl,
                streamUrls: data.streamUrls,
              },
              playedAt: data.playedAt?.toDate ? data.playedAt.toDate().toISOString() : data.playedAt,
            };
          });
          storage.set('history', entries);
          callback(entries);
        },
        (error) => {
          console.warn('[Zunio DB] History snapshot error:', error);
          callback(local);
        }
      );
    } catch (e) {
      console.warn('[Zunio DB] Failed to subscribe to history:', e);
      return () => {};
    }
  },

  // ==================== BACKUP / EXPORT / IMPORT ====================

  /**
   * Export user playlists and liked songs as JSON backup
   */
  exportBackup(): string {
    const data = {
      zunio_version: '1.0',
      exportedAt: new Date().toISOString(),
      likedSongs: Object.values(storage.get<Record<string, Track>>('liked_songs', {})),
      playlists: Object.values(storage.get<Record<string, Playlist>>('playlists', {})),
    };
    return JSON.stringify(data, null, 2);
  },

  /**
   * Import playlists and liked songs from JSON backup
   */
  importBackup(uid: string, jsonString: string): { success: boolean; importedPlaylists: number; importedSongs: number } {
    try {
      const parsed = JSON.parse(jsonString);
      const liked = parsed.likedSongs || [];
      const playlists = parsed.playlists || [];

      // Merge liked songs
      const localLiked = storage.get<Record<string, Track>>('liked_songs', {});
      liked.forEach((song: Track) => {
        localLiked[song.id] = song;
      });
      storage.set('liked_songs', localLiked);

      // Merge playlists
      const localPlaylists = storage.get<Record<string, Playlist>>('playlists', {});
      playlists.forEach((p: Playlist) => {
        localPlaylists[p.id] = p;
        if (db && uid && !uid.startsWith('local_guest')) {
          this.savePlaylist(uid, p);
        }
      });
      storage.set('playlists', localPlaylists);

      return {
        success: true,
        importedPlaylists: playlists.length,
        importedSongs: liked.length,
      };
    } catch (e) {
      console.error('[Zunio DB] Backup import failed:', e);
      return { success: false, importedPlaylists: 0, importedSongs: 0 };
    }
  },
};
