import { useState } from "react";
import type { YouTubeChannel, YouTubeVideo } from "../../data/youtube";
import { VideoCard } from "./VideoCard";

export interface VideoGridProps {
  videos: YouTubeVideo[];
  channels: YouTubeChannel[];
}

export function VideoGrid({ videos, channels }: VideoGridProps) {
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);

  if (videos.length === 0) return null;

  const channelMap = new Map(channels.map((channel) => [channel.id, channel]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3 pb-3 border-b border-[var(--border)]">
        <h3 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[var(--text)]">
          Featured videos
        </h3>
        <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
          {videos.length} {videos.length === 1 ? "video" : "videos"}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {videos.map((video) => (
          <VideoCard
            key={video.id}
            video={video}
            channel={channelMap.get(video.channelId)}
            isPlaying={activeVideoId === video.id}
            onActivate={() => setActiveVideoId(video.id)}
          />
        ))}
      </div>
    </div>
  );
}

export default VideoGrid;
