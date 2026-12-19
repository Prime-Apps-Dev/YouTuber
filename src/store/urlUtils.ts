/**
 * Multi-platform video/audio URL recognition and extraction utilities.
 */

export const SUPPORTED_MEDIA_HOSTS = [
  'youtube.com',
  'youtu.be',
  'music.youtube.com',
  'instagram.com',
  'tiktok.com',
  'vm.tiktok.com',
  'vimeo.com',
  'twitch.tv',
  'clips.twitch.tv',
  'x.com',
  'twitter.com',
  'vk.com',
  'vkvideo.ru',
  'rutube.ru',
  'soundcloud.com',
  'dailymotion.com',
  'ok.ru',
  'reddit.com',
  'facebook.com',
  'fb.watch',
  'bilibili.com',
  'bandcamp.com',
  'loom.com',
  'ted.com',
];

/**
 * Checks whether a URL belongs to a known yt-dlp supported video/audio platform.
 */
export function isSupportedVideoUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    return SUPPORTED_MEDIA_HOSTS.some((domain) => host === domain || host.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

/**
 * Extracts all supported video/audio platform URLs from free-form text.
 */
export function extractSupportedUrls(text: string): string[] {
  const genericUrlRegex = /https?:\/\/[^\s<>"')\]}]+/gi;
  const matches = text.match(genericUrlRegex) || [];
  const cleaned = matches
    .map((u) => u.replace(/[.,;:!?]+$/, '').trim())
    .filter((u) => isSupportedVideoUrl(u));
  return Array.from(new Set(cleaned));
}

/**
 * Extracts all valid YouTube URLs from text (preserved for backward compatibility).
 */
export function extractYouTubeUrls(text: string): string[] {
  const urlRegex =
    /(https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/|playlist\?list=)|youtu\.be\/)[^\s&]+[^\s.,;:!?"')\]])/gi;
  const matches = text.match(urlRegex) || [];
  return Array.from(new Set(matches.map((u) => u.trim())));
}
