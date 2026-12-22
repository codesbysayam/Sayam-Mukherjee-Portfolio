/**
 * Verified YouTube Creator Portfolio Data
 *
 * Strictly contains verified active channel records and genuine published videos.
 * - Do NOT add terminated/defunct channels (Daily Decipher, BEASTIFIED).
 * - Do NOT invent channel URLs, video IDs, titles, thumbnails, or engagement metrics.
 * - Channels without a verified URL stay hidden until their official URL is supplied.
 */

export interface YouTubeChannel {
  id: string;
  name: string;
  description: string;
  category: string;
  url: string;
  handle?: string;
  thumbnailUrl?: string;
  verified: boolean;
}

export interface YouTubeVideo {
  id: string;
  title: string;
  channelId: string;
  videoUrl: string;
  publishedAt?: string;
  verified: boolean;
}

export const youtubeChannels: YouTubeChannel[] = [
  {
    id: "obsidian-optics",
    name: "Obsidian Optics",
    description:
      "Technology, AI, finance, psychology and real-world systems.",
    category: "Knowledge & Technology",
    url: "https://www.youtube.com/@ObsidianOptics_in",
    handle: "@ObsidianOptics_in",
    verified: true,
  },
  {
    id: "quickflicks",
    name: "QuickFlicks",
    description: "Entertainment, podcasts and short-form content.",
    category: "Entertainment",
    url: "",
    verified: false,
  },
  {
    id: "focus-soundscape",
    name: "The Focus Soundscape",
    description: "Long-form relaxing music and study soundscapes.",
    category: "Music & Productivity",
    url: "",
    verified: false,
  },
  {
    id: "riseably",
    name: "Riseably",
    description: "Self-improvement, personal development and motivation.",
    category: "Personal Development",
    url: "",
    verified: false,
  },
];

/**
 * Add only genuine, verified published YouTube video URLs.
 * Never invent video IDs, titles, thumbnails, or view counts.
 */
export const youtubeVideos: YouTubeVideo[] = [];

const YOUTUBE_VIDEO_ID_PATTERN =
  /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})(?:[?&#/]|$)/;

/**
 * Safely extracts an 11-character YouTube video ID from a verified video URL.
 */
export function extractYouTubeVideoId(videoUrl: string): string | null {
  if (!videoUrl || typeof videoUrl !== "string") return null;
  const trimmed = videoUrl.trim();
  if (!trimmed) return null;
  const match = trimmed.match(YOUTUBE_VIDEO_ID_PATTERN);
  return match ? match[1] : null;
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function getYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`;
}

export function getActiveYouTubeChannels(): YouTubeChannel[] {
  return youtubeChannels.filter(
    (channel) => channel.verified && Boolean(channel.url.trim())
  );
}

export function getActiveYouTubeVideos(
  activeChannels: YouTubeChannel[] = getActiveYouTubeChannels()
): YouTubeVideo[] {
  const activeIds = new Set(activeChannels.map((channel) => channel.id));
  return youtubeVideos.filter(
    (video) =>
      video.verified &&
      activeIds.has(video.channelId) &&
      Boolean(extractYouTubeVideoId(video.videoUrl))
  );
}
