import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import type { Track, AudioQuality, RepeatMode, PlaybackState } from '@/types/music';
import { storage } from '@/utils/storage';
import { dbService } from '@/services/dbService';
import { authService } from '@/services/authService';
import { musicEngine } from '@/services/musicEngine';

interface AudioEngineContextValue {
  currentTrack: Track | null;
  playbackState: PlaybackState;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  quality: AudioQuality;
  repeatMode: RepeatMode;
  isShuffled: boolean;
  queue: Track[];
  queueIndex: number;
  
  // Actions
  playTrack: (track: Track, newQueue?: Track[]) => void;
  togglePlayPause: () => void;
  seek: (seconds: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  setQuality: (quality: AudioQuality) => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (startIndex: number, endIndex: number) => void;
  clearQueue: () => void;
}

const AudioEngineContext = createContext<AudioEngineContextValue | null>(null);

export const AudioEngineProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // References to primary audio and secondary prebuffering audio
  const primaryAudio = useRef<HTMLAudioElement | null>(null);
  const secondaryAudio = useRef<HTMLAudioElement | null>(null);

  // Stored state
  const initialQuality = storage.get<AudioQuality>('quality', '320k');
  const initialVolume = storage.get<number>('volume', 0.85);
  const initialMuted = storage.get<boolean>('muted', false);

  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(initialVolume);
  const [isMuted, setIsMuted] = useState(initialMuted);
  const [quality, setQualityState] = useState<AudioQuality>(initialQuality);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [isShuffled, setIsShuffled] = useState(false);
  const [queue, setQueue] = useState<Track[]>([]);
  const [originalQueue, setOriginalQueue] = useState<Track[]>([]);
  const [queueIndex, setQueueIndex] = useState(-1);

  // Initialize audio elements
  useEffect(() => {
    if (!primaryAudio.current) {
      primaryAudio.current = new Audio();
      primaryAudio.current.preload = 'auto';
    }
    if (!secondaryAudio.current) {
      secondaryAudio.current = new Audio();
      secondaryAudio.current.preload = 'auto';
    }

    const audio = primaryAudio.current;
    // Logarithmic volume curve: audio.volume = Math.pow(vol, 2)
    audio.volume = isMuted ? 0 : Math.pow(volume, 2);

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onDurationChange = () => setDuration(audio.duration || 0);
    const onPlay = () => setPlaybackState('playing');
    const onPause = () => setPlaybackState('paused');
    const onWaiting = () => setPlaybackState('loading');
    const onPlaying = () => setPlaybackState('playing');
    const onError = (e: any) => {
      console.warn('[Zunio Audio Engine] Audio error:', e);
      setPlaybackState('error');
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('durationchange', onDurationChange);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('error', onError);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('durationchange', onDurationChange);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('error', onError);
    };
  }, []);

  // Update volume
  useEffect(() => {
    if (primaryAudio.current) {
      primaryAudio.current.volume = isMuted ? 0 : Math.pow(volume, 2);
    }
    storage.set('volume', volume);
    storage.set('muted', isMuted);
  }, [volume, isMuted]);

  // Resolve best stream URL based on quality
  const getStreamUrl = useCallback((track: Track, q: AudioQuality): string => {
    if (track.streamUrls && track.streamUrls[q]) {
      return track.streamUrls[q];
    }
    if (track.directStreamUrl) {
      return track.directStreamUrl;
    }
    if (track.streamUrls?.['320k']) return track.streamUrls['320k'];
    if (track.streamUrls?.['160k']) return track.streamUrls['160k'];
    if (track.streamUrls?.['96k']) return track.streamUrls['96k'];
    return '';
  }, []);

  // Prebuffer next track in queue
  const prebufferNextTrack = useCallback((nextIdx: number, q: AudioQuality) => {
    if (!queue[nextIdx] || !secondaryAudio.current) return;
    const nextTrack = queue[nextIdx];
    const url = getStreamUrl(nextTrack, q);
    if (url && secondaryAudio.current.src !== url) {
      secondaryAudio.current.src = url;
      secondaryAudio.current.load();
    }
  }, [queue, getStreamUrl]);

  // Play a specific track
  const playTrack = useCallback((track: Track, newQueue?: Track[]) => {
    const audio = primaryAudio.current;
    if (!audio) return;

    let targetQueue = queue;
    let targetIndex = 0;

    if (newQueue && newQueue.length > 0) {
      targetQueue = newQueue;
      setOriginalQueue(newQueue);
      setQueue(newQueue);
      targetIndex = newQueue.findIndex((t) => t.id === track.id);
      if (targetIndex === -1) targetIndex = 0;
    } else {
      const idx = queue.findIndex((t) => t.id === track.id);
      if (idx !== -1) {
        targetIndex = idx;
      } else {
        targetQueue = [track, ...queue];
        setQueue(targetQueue);
        targetIndex = 0;
      }
    }

    setQueueIndex(targetIndex);
    setCurrentTrack(track);
    setPlaybackState('loading');

    const streamUrl = getStreamUrl(track, quality);
    if (streamUrl) {
      audio.src = streamUrl;
      audio.play().catch((err) => {
        console.warn('[Zunio Audio] Autoplay deferred / interrupted:', err);
      });
    }

    // Pre-buffer upcoming track
    const nextIdx = targetIndex + 1;
    if (nextIdx < targetQueue.length) {
      prebufferNextTrack(nextIdx, quality);
    }

    // Record listening history & dynamic vibe artist
    musicEngine.recordArtistVibe(track.artist);
    const user = authService.getCurrentUser();
    dbService.recordPlay(user ? user.uid : 'local_guest', track);

    // Spotify-style Autoplay Radio: if playing a single song or near end of queue, silently queue similar vibe/viral/niche tracks
    if (targetIndex >= targetQueue.length - 1) {
      const existingIds = targetQueue.map((t) => t.id);
      musicEngine
        .getSmartRecommendations(track, existingIds)
        .then((recs) => {
          if (recs.length === 0) return;
          setQueue((prev) => {
            const seen = new Set(prev.map((t) => t.id));
            const uniqueRecs = recs.filter((r) => !seen.has(r.id));
            if (uniqueRecs.length === 0) return prev;
            return [...prev, ...uniqueRecs];
          });
        })
        .catch(() => {});
    }
  }, [queue, quality, getStreamUrl, prebufferNextTrack]);

  // Smart Next Track
  const nextTrack = useCallback(() => {
    if (queue.length === 0) return;
    if (repeatMode === 'one' && currentTrack) {
      if (primaryAudio.current) {
        primaryAudio.current.currentTime = 0;
        primaryAudio.current.play();
      }
      return;
    }

    let nextIdx = queueIndex + 1;
    if (nextIdx >= queue.length) {
      if (repeatMode === 'all') {
        nextIdx = 0;
      } else if (currentTrack) {
        // Fetch vibe-matched radio recommendations if user hits Next at end of queue
        musicEngine
          .getSmartRecommendations(currentTrack, queue.map((t) => t.id))
          .then((recs) => {
            if (recs.length > 0) {
              playTrack(recs[0], [...queue, ...recs]);
            } else {
              setPlaybackState('paused');
            }
          })
          .catch(() => setPlaybackState('paused'));
        return;
      } else {
        setPlaybackState('paused');
        return;
      }
    }

    const next = queue[nextIdx];
    if (next) {
      playTrack(next);
    }
  }, [queue, queueIndex, repeatMode, currentTrack, playTrack]);

  // Smart Previous Track: if > 3s, restart track; else go to previous track
  const prevTrack = useCallback(() => {
    const audio = primaryAudio.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }

    let prevIdx = queueIndex - 1;
    if (prevIdx < 0) {
      prevIdx = repeatMode === 'all' ? queue.length - 1 : 0;
    }

    const prev = queue[prevIdx];
    if (prev) {
      playTrack(prev);
    }
  }, [queue, queueIndex, repeatMode, playTrack]);

  // Handle track ending
  useEffect(() => {
    const audio = primaryAudio.current;
    if (!audio) return;

    const onEnded = () => {
      nextTrack();
    };

    audio.addEventListener('ended', onEnded);
    return () => audio.removeEventListener('ended', onEnded);
  }, [nextTrack]);

  // Toggle Play / Pause
  const togglePlayPause = useCallback(() => {
    const audio = primaryAudio.current;
    if (!audio) return;
    if (audio.paused) {
      if (!currentTrack && queue.length > 0) {
        playTrack(queue[0]);
      } else {
        audio.play().catch(console.warn);
      }
    } else {
      audio.pause();
    }
  }, [currentTrack, queue, playTrack]);

  // Seek
  const seek = useCallback((seconds: number) => {
    const audio = primaryAudio.current;
    if (audio) {
      audio.currentTime = Math.max(0, Math.min(seconds, duration));
      setCurrentTime(audio.currentTime);
    }
  }, [duration]);

  // Volume slider
  const setVolume = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolumeState(clamped);
    if (isMuted && clamped > 0) setIsMuted(false);
  }, [isMuted]);

  // Mute toggle
  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  // Quality switch while preserving playback position
  const setQuality = useCallback((newQuality: AudioQuality) => {
    setQualityState(newQuality);
    storage.set('quality', newQuality);

    const audio = primaryAudio.current;
    if (!audio || !currentTrack) return;

    const streamUrl = getStreamUrl(currentTrack, newQuality);
    if (streamUrl && audio.src !== streamUrl) {
      const savedTime = audio.currentTime;
      const wasPlaying = !audio.paused;

      audio.src = streamUrl;
      audio.currentTime = savedTime;
      if (wasPlaying) {
        audio.play().catch(console.warn);
      }
    }
  }, [currentTrack, getStreamUrl]);

  // Fisher-Yates True Shuffle
  const toggleShuffle = useCallback(() => {
    setIsShuffled((prev) => {
      const nextShuffled = !prev;
      if (nextShuffled) {
        if (queue.length <= 1) return true;
        // Keep current track at head, shuffle remainder
        const current = queue[queueIndex] || queue[0];
        const remaining = queue.filter((t) => t.id !== current.id);
        for (let i = remaining.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
        }
        const shuffledList = [current, ...remaining];
        setQueue(shuffledList);
        setQueueIndex(0);
      } else {
        // Restore original queue order
        if (originalQueue.length > 0) {
          const current = queue[queueIndex];
          const newIdx = originalQueue.findIndex((t) => t.id === current?.id);
          setQueue(originalQueue);
          setQueueIndex(newIdx !== -1 ? newIdx : 0);
        }
      }
      return nextShuffled;
    });
  }, [queue, queueIndex, originalQueue]);

  // Repeat Mode Cycle: Off -> All -> One
  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((prev) => {
      if (prev === 'off') return 'all';
      if (prev === 'all') return 'one';
      return 'off';
    });
  }, []);

  // Queue manipulation
  const addToQueue = useCallback((track: Track) => {
    setQueue((prev) => [...prev, track]);
    setOriginalQueue((prev) => [...prev, track]);
  }, []);

  const removeFromQueue = useCallback((index: number) => {
    setQueue((prev) => prev.filter((_, i) => i !== index));
    setOriginalQueue((prev) => prev.filter((_, i) => i !== index));
    if (index < queueIndex) {
      setQueueIndex((prev) => prev - 1);
    }
  }, [queueIndex]);

  const reorderQueue = useCallback((startIdx: number, endIdx: number) => {
    setQueue((prev) => {
      const result = Array.from(prev);
      const [removed] = result.splice(startIdx, 1);
      result.splice(endIdx, 0, removed);
      return result;
    });
  }, []);

  const clearQueue = useCallback(() => {
    if (currentTrack) {
      setQueue([currentTrack]);
      setOriginalQueue([currentTrack]);
      setQueueIndex(0);
    } else {
      setQueue([]);
      setOriginalQueue([]);
      setQueueIndex(-1);
    }
  }, [currentTrack]);

  // Native OS Media Session API
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist,
      album: currentTrack.album,
      artwork: [
        { src: currentTrack.artworkUrl, sizes: '96x96', type: 'image/jpeg' },
        { src: currentTrack.artworkUrl, sizes: '256x256', type: 'image/jpeg' },
        { src: currentTrack.artworkUrl, sizes: '512x512', type: 'image/jpeg' },
      ],
    });

    navigator.mediaSession.setActionHandler('play', togglePlayPause);
    navigator.mediaSession.setActionHandler('pause', togglePlayPause);
    navigator.mediaSession.setActionHandler('previoustrack', prevTrack);
    navigator.mediaSession.setActionHandler('nexttrack', nextTrack);
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (details.seekTime !== undefined) seek(details.seekTime);
    });
    navigator.mediaSession.setActionHandler('seekbackward', (details) => {
      seek(currentTime - (details.seekOffset || 10));
    });
    navigator.mediaSession.setActionHandler('seekforward', (details) => {
      seek(currentTime + (details.seekOffset || 10));
    });

    return () => {
      navigator.mediaSession.setActionHandler('play', null);
      navigator.mediaSession.setActionHandler('pause', null);
      navigator.mediaSession.setActionHandler('previoustrack', null);
      navigator.mediaSession.setActionHandler('nexttrack', null);
      navigator.mediaSession.setActionHandler('seekto', null);
      navigator.mediaSession.setActionHandler('seekbackward', null);
      navigator.mediaSession.setActionHandler('seekforward', null);
    };
  }, [currentTrack, currentTime, togglePlayPause, prevTrack, nextTrack, seek]);

  const value: AudioEngineContextValue = {
    currentTrack,
    playbackState,
    isPlaying: playbackState === 'playing',
    currentTime,
    duration,
    volume,
    isMuted,
    quality,
    repeatMode,
    isShuffled,
    queue,
    queueIndex,
    playTrack,
    togglePlayPause,
    seek,
    setVolume,
    toggleMute,
    setQuality,
    toggleShuffle,
    cycleRepeatMode,
    nextTrack,
    prevTrack,
    addToQueue,
    removeFromQueue,
    reorderQueue,
    clearQueue,
  };

  return <AudioEngineContext.Provider value={value}>{children}</AudioEngineContext.Provider>;
};

export const useAudioEngine = () => {
  const ctx = useContext(AudioEngineContext);
  if (!ctx) throw new Error('useAudioEngine must be used within AudioEngineProvider');
  return ctx;
};
