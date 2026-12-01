import {
  signInAnonymously,
  signInWithPopup,
  signOut as firebaseSignOut,
  GoogleAuthProvider,
  onAuthStateChanged,
  linkWithPopup,
  type User,
} from 'firebase/auth';
import { auth } from './firebase';
import { storage } from '@/utils/storage';
import type { UserProfile, UserPreferences } from '@/types/user';

const defaultPreferences: UserPreferences = {
  audioQuality: '320k',
  theme: 'dark',
  crossfade: 3,
  volume: 0.8,
};

export const authService = {
  /**
   * Listen to auth state transitions.
   */
  onAuthStateChanged(callback: (user: User | null) => void) {
    if (!auth) {
      callback(null);
      return () => {};
    }
    return onAuthStateChanged(auth, (user) => {
      if (user) {
        storage.set('guest_mode', false);
      }
      callback(user);
    });
  },

  /**
   * Returns currently signed-in user
   */
  getCurrentUser(): User | null {
    return auth ? auth.currentUser : null;
  },

  /**
   * Sign in anonymously as Guest
   */
  async signInAsGuest(): Promise<User> {
    try {
      if (!auth) throw new Error('Firebase Auth not configured');
      const cred = await signInAnonymously(auth);
      storage.set('guest_mode', true);
      return cred.user;
    } catch (error) {
      console.warn('[Zunio Auth] Anonymous sign-in fallback triggered:', error);
      storage.set('guest_mode', true);
      // Return synthetic guest user representation for offline/blocked environments
      return {
        uid: 'local_guest_' + Math.random().toString(36).slice(2, 9),
        isAnonymous: true,
        displayName: 'Guest Listener',
        email: null,
        photoURL: null,
      } as unknown as User;
    }
  },

  /**
   * Sign in with Google with automatic guest account linking
   */
  async signInWithGoogle(): Promise<User> {
    if (!auth) {
      throw new Error('Firebase credentials are not configured in this deployment.');
    }
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const currentUser = auth.currentUser;

    if (currentUser && currentUser.isAnonymous) {
      try {
        // Link anonymous account to preserve local playlists and liked songs
        const linkedResult = await linkWithPopup(currentUser, provider);
        storage.set('guest_mode', false);
        return linkedResult.user;
      } catch (linkError: any) {
        // If account already exists with Google, sign in directly
        if (linkError?.code === 'auth/credential-already-in-use') {
          const directResult = await signInWithPopup(auth, provider);
          storage.set('guest_mode', false);
          return directResult.user;
        }
        throw linkError;
      }
    }

    const result = await signInWithPopup(auth, provider);
    storage.set('guest_mode', false);
    return result.user;
  },

  /**
   * Sign out
   */
  async signOut(): Promise<void> {
    storage.remove('guest_mode');
    if (auth) {
      await firebaseSignOut(auth);
    }
  },

  /**
   * Build UserProfile representation
   */
  formatUserProfile(user: User | null): UserProfile | null {
    if (!user) return null;
    const storedPrefs = storage.get<UserPreferences>('preferences', defaultPreferences);

    return {
      uid: user.uid,
      displayName: user.displayName || (user.isAnonymous ? 'Guest Listener' : 'Zunio Member'),
      email: user.email,
      photoURL: user.photoURL,
      isAnonymous: user.isAnonymous,
      preferences: storedPrefs,
      createdAt: user.metadata?.creationTime || new Date().toISOString(),
      lastActive: new Date().toISOString(),
    };
  },
};
