import { ArrowUpRight, Play } from "lucide-react";
import {
  extractYouTubeVideoId,
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  type YouTubeChannel,
  type YouTubeVideo,
} from "../../data/youtube";

export interface VideoCardProps {
  video: YouTubeVideo;
  channel?: YouTubeChannel;
  isPlaying: boolean;
  onActivate: () => void;
}

export function VideoCard({
  video,
  channel,
  isPlaying,
  onActivate,
}: VideoCardProps) {
  if (!video.verified) return null;

  const videoId = extractYouTubeVideoId(video.videoUrl);
  if (!videoId) return null;

  const thumbnailUrl = getYouTubeThumbnailUrl(videoId);
  const embedUrl = getYouTubeEmbedUrl(videoId);

  return (
    <article className="group flex flex-col justify-between min-w-0 h-full overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] transition-[border-color] duration-200 hover:border-[var(--accent)]">
      <div className="relative aspect-video w-full overflow-hidden bg-[#171B14]">
        {isPlaying ? (
          <iframe
            src={embedUrl}
            title={video.title}
            loading="lazy"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="w-full h-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={onActivate}
            aria-label={`Play ${video.title}`}
            className="relative block w-full h-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <img
              src={thumbnailUrl}
              alt={`Thumbnail for ${video.title}`}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
            <span
              className="absolute inset-0 bg-[#171B14]/30 flex items-center justify-center transition-colors duration-200 group-hover:bg-[#171B14]/45"
              aria-hidden="true"
            >
              <span className="w-12 h-12 rounded-full bg-[#C7F04A] text-[#171B14] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
              </span>
            </span>
          </button>
        )}
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4 min-w-0">
        <div className="space-y-1.5 min-w-0">
          <h4 className="font-display text-sm sm:text-base font-bold leading-snug text-[var(--text)] line-clamp-2 break-words">
            {video.title}
          </h4>

          {channel && (
            <p className="text-xs font-mono text-[var(--text-muted)] truncate">
              {channel.name}
            </p>
          )}
        </div>

        <a
          href={video.videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Watch ${video.title} on YouTube (opens in a new tab)`}
          className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] w-fit text-xs sm:text-sm font-semibold text-[var(--accent)] hover:underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[3px]"
        >
          <span>Watch on YouTube</span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}

export default VideoCard;
