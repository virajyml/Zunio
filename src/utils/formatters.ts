export function formatDuration(seconds: number | undefined | null): string {
  if (!seconds || isNaN(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function formatBitrate(bitrate: string): string {
  if (bitrate === '320k') return '320 kbps (High)';
  if (bitrate === '160k') return '160 kbps (Medium)';
  return '96 kbps (Low)';
}

export function sanitizeHtml(str: string): string {
  if (!str) return '';
  return str
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}
