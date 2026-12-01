import { useEffect } from 'react';
import { useAudioEngine } from '@/context/AudioEngineContext';
import { useAuth } from '@/context/AuthContext';

export function useKeyboardShortcuts(onFocusSearch?: () => void) {
  const {
    togglePlayPause,
    seek,
    currentTime,
    duration,
    toggleMute,
    nextTrack,
    prevTrack,
    currentTrack,
  } = useAudioEngine();
  const { toggleLike } = useAuth();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is currently typing in an input, textarea, or contentEditable element
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      // Cmd/Ctrl + K or '/' to focus search
      if ((e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) && onFocusSearch) {
        e.preventDefault();
        onFocusSearch();
        return;
      }

      // Space: Play/Pause
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
        return;
      }

      // Seek backward 5s: Left Arrow
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seek(Math.max(0, currentTime - 5));
        return;
      }

      // Seek forward 5s: Right Arrow
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        seek(Math.min(duration, currentTime + 5));
        return;
      }

      // Next Track: Shift + N
      if (e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        nextTrack();
        return;
      }

      // Prev Track: Shift + P
      if (e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        prevTrack();
        return;
      }

      // Mute: M
      if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleMute();
        return;
      }

      // Like: L
      if (e.key.toLowerCase() === 'l' && currentTrack) {
        e.preventDefault();
        toggleLike(currentTrack);
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    togglePlayPause,
    seek,
    currentTime,
    duration,
    toggleMute,
    nextTrack,
    prevTrack,
    currentTrack,
    toggleLike,
    onFocusSearch,
  ]);
}
