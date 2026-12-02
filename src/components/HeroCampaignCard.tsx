import React, { useState } from 'react';
import { Play, X } from 'lucide-react';
import type { Track } from '@/types/music';

interface HeroCampaignCardProps {
  featuredTrack?: Track;
  onPlay: (track?: Track) => void;
}

export const HeroCampaignCard: React.FC<HeroCampaignCardProps> = ({ featuredTrack, onPlay }) => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="relative rounded-2xl overflow-hidden bg-[#09090B] border border-white/10 shadow-2xl my-2 min-h-[240px] sm:min-h-[270px] flex items-center group">
      {/* Full-Bleed Crisp Cinematic Background Image */}
      <img
        src="/hero-christmas.jpg"
        alt="Holiday Atmosphere"
        className="absolute inset-0 w-full h-full object-cover object-left"
      />

      {/* Smooth Editorial Gradient Scrim (Left photo visible -> Right deep dark obsidian for crisp text) */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/60 to-black/30 md:bg-gradient-to-r md:from-black/15 md:via-black/75 md:to-[#09090B]/98" />

      {/* Dismiss Button */}
      <button
        onClick={() => setDismissed(true)}
        className="absolute top-4 right-4 z-20 p-1.5 rounded-full bg-black/40 hover:bg-black/70 text-white/70 hover:text-white backdrop-blur-md transition-colors"
        title="Dismiss banner"
      >
        <X className="w-4 h-4" />
      </button>

      {/* Content Overlay (Right-aligned on desktop, bottom-aligned on mobile) */}
      <div className="relative z-10 w-full flex justify-end p-6 sm:p-8 md:p-10">
        <div className="w-full md:w-7/12 lg:w-6/12 space-y-4">
          {/* Compact Track Pill */}
          <div className="inline-flex items-center gap-2.5 pr-3.5 pl-1.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/10">
            <img
              src={featuredTrack?.artworkUrl || '/favicon.svg'}
              alt={featuredTrack?.title || 'Last Christmas'}
              className="w-6 h-6 rounded-full object-cover shrink-0"
            />
            <span className="text-xs font-semibold text-white truncate max-w-[200px] sm:max-w-none">
              {featuredTrack?.title || 'Last Christmas'}
            </span>
            <span className="text-xs text-white/50">•</span>
            <span className="text-xs text-white/75 truncate">
              {featuredTrack?.artist || 'Wham!'}
            </span>
          </div>

          {/* Bold Editorial Headline */}
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight leading-[1.1] font-['Plus_Jakarta_Sans']">
              Why wait for Christmas? Start it now.
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300/90 max-w-md leading-relaxed">
              The songs that make the holidays sound like home.
            </p>
          </div>

          {/* Crisp Pill CTA */}
          <div className="pt-1">
            <button
              onClick={() => onPlay(featuredTrack)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white text-black font-bold text-xs sm:text-sm hover:bg-zinc-200 hover:scale-[1.02] active:scale-95 transition-all shadow-xl"
            >
              <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-black" />
              <span>Listen now</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
