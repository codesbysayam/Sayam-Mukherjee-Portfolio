import { ArrowUpRight } from "lucide-react";
import type { YouTubeChannel } from "../../data/youtube";

export interface ChannelCardProps {
  channel: YouTubeChannel;
}

export function ChannelCard({ channel }: ChannelCardProps) {
  if (!channel.verified || !channel.url.trim()) return null;

  return (
    <article
      className="group flex flex-col justify-between min-w-0 h-full rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] p-5 sm:p-6 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)]"
    >
      <div className="space-y-4 min-w-0">
        {channel.thumbnailUrl && (
          <div className="w-12 h-12 rounded-[8px] overflow-hidden border border-[var(--border)] bg-[var(--surface)] shrink-0">
            <img
              src={channel.thumbnailUrl}
              alt={`${channel.name} official channel avatar`}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="space-y-2 min-w-0">
          <span className="block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            {channel.category}
          </span>

          <h3 className="font-display text-lg sm:text-xl font-bold tracking-[-0.02em] leading-snug text-[var(--text)] break-words">
            {channel.name}
          </h3>

          {channel.handle && (
            <p className="font-mono text-xs text-[var(--text-muted)] break-all">
              {channel.handle}
            </p>
          )}

          <p className="text-sm leading-[1.65] text-[var(--text-secondary)]">
            {channel.description}
          </p>
        </div>
      </div>

      <div className="pt-6">
        <a
          href={channel.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Visit ${channel.name} on YouTube (opens in a new tab)`}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] w-full sm:w-auto px-4 py-2.5 rounded-[8px] bg-[var(--accent-fill)] text-[var(--accent-contrast)] text-xs sm:text-sm font-semibold font-sans hover:bg-[var(--accent-strong)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap"
        >
          <span>Visit Channel</span>
          <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}

export default ChannelCard;
