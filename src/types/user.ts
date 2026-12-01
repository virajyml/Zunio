import type { AudioQuality } from './music';

export interface UserPreferences {
  audioQuality: AudioQuality;
  theme: 'dark' | 'light';
  crossfade: number; // 0-12s
  volume: number;    // 0-1
}

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  isAnonymous: boolean;
  preferences: UserPreferences;
  createdAt: string;
  lastActive: string;
}
