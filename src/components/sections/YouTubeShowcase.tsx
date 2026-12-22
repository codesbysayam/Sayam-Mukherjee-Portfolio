import { memo } from "react";
import { ArrowLeft } from "lucide-react";
import {
  getActiveYouTubeChannels,
  getActiveYouTubeVideos,
} from "../../data/youtube";
import { ChannelCard } from "../youtube/ChannelCard";
import { VideoGrid } from "../youtube/VideoGrid";

export interface YouTubeShowcaseProps {
  onBack?: () => void;
}

function YouTubeShowcaseComponent({ onBack }: YouTubeShowcaseProps) {
  const activeChannels = getActiveYouTubeChannels();
  const activeVideos = getActiveYouTubeVideos(activeChannels);

  return (
    <section
      id="youtube-showcase"
      aria-labelledby="youtube-showcase-heading"
      className="w-full min-w-0 font-sans py-4 sm:py-6 space-y-10 sm:space-y-12"
    >
      <span id="creator-showcase" className="sr-only" aria-hidden="true" />
      <span id="video-showcase" className="sr-only" aria-hidden="true" />

      {onBack && (
        <div>
          <button
            type="button"
            onClick={onBack}
            className="btn btn-secondary min-h-[44px] px-3.5 py-2 text-xs font-mono"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Back to Experience</span>
          </button>
        </div>
      )}

      {/* Compact Section Heading */}
      <header className="max-w-2xl space-y-3 pb-6 border-b border-[var(--border)]">
        <span className="block font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
          Content &amp; Media
        </span>

        <h1
          id="youtube-showcase-heading"
          className="font-display font-bold tracking-[-0.025em] leading-[1.08] text-[var(--text)]"
          style={{ fontSize: "clamp(1.75rem, 3.6vw, 2.75rem)" }}
        >
          Selected channels and work.
        </h1>

        <p className="text-sm sm:text-base leading-[1.65] text-[var(--text-secondary)]">
          A collection of my active content channels and published videos.
        </p>
      </header>

      {/* Verified Active Channels Directory */}
      {activeChannels.length > 0 && (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
          aria-label="Active YouTube channels"
        >
          {activeChannels.map((channel) => (
            <ChannelCard key={channel.id} channel={channel} />
          ))}
        </div>
      )}

      {/* Verified Published Videos (hidden cleanly when no verified records exist) */}
      {activeVideos.length > 0 && (
        <VideoGrid videos={activeVideos} channels={activeChannels} />
      )}
    </section>
  );
}

export const YouTubeShowcase = memo(YouTubeShowcaseComponent);
export default YouTubeShowcase;
