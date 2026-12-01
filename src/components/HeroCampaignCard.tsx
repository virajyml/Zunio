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
    <div className="relative rounded-2xl overflow-hidden bg-[#0C0C12] border border-[#27272A] shadow-2xl flex flex-col md:flex-row items-stretch my-2 group transition-all duration-300">
      {/* Left Column: Full-Bleed High-Res Atmospheric Photography (Matching User Screenshot) */}
      <div className="relative w-full md:w-5/12 h-56 md:h-72 lg:h-80 shrink-0 overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1543257580-7269da773bf5?w=1000&auto=format&fit=crop&q=80"
          alt="Warm Festive & Holiday Atmosphere"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-transparent via-transparent to-[#0C0C12]/90 md:to-[#0C0C12]" />
      </div>

      {/* Right Column: Deep Obsidian Editorial Content Panel */}
      <div className="relative w-full md:w-7/12 p-6 md:p-8 flex flex-col justify-between bg-[#0C0C12] overflow-hidden">
        {/* Top Meta Bar + Dismiss Button */}
        <div className="flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-md overflow-hidden bg-red-900/60 border border-white/10 shrink-0 shadow-sm flex items-center justify-center">
              <img
                src={featuredTrack?.artworkUrl || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=100&auto=format&fit=crop&q=80'}
                alt="Thumbnail"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <div className="text-xs md:text-sm font-bold text-white tracking-tight leading-none font-['Plus_Jakarta_Sans']">
                Holiday Sessions at Full Volume
              </div>
              <div className="text-[10px] font-mono font-semibold text-[#8F8F99] tracking-wider uppercase mt-1">
                ZUNIO CURATED SPECIAL
              </div>
            </div>
          </div>

          <button
            onClick={() => setDismissed(true)}
            className="p-1 rounded-md text-[#8F8F99] hover:text-white hover:bg-white/5 transition-colors"
            title="Dismiss banner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Central Punchy Editorial Headline & Subtitle */}
        <div className="my-4 md:my-5 z-10">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#F4F4F5] tracking-tight leading-tight font-['Plus_Jakarta_Sans']">
            Why wait for Christmas? Start it now.
          </h1>
          <p className="text-xs sm:text-sm text-[#8F8F99] mt-2 max-w-lg leading-relaxed font-normal">
            The songs that make the holidays sound like home. Streaming zero-ad in master 320kbps audio.
          </p>
        </div>

        {/* Bottom CTA Row: Pill Listen Now Button */}
        <div className="z-10 pt-1">
          <button
            onClick={() => onPlay(featuredTrack)}
            className="inline-flex items-center gap-2.5 px-6 py-2.5 rounded-full bg-white text-black font-bold text-xs sm:text-sm hover:bg-zinc-200 transition-all hover:scale-105 active:scale-95 shadow-xl"
          >
            <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-black" />
            <span>Listen now</span>
          </button>
        </div>

        {/* Subtle Decorative Arc Graphic (Matching User Reference Image) */}
        <div
          aria-hidden="true"
          className="absolute -bottom-14 -right-14 w-52 h-52 md:w-64 md:h-64 rounded-full border-[20px] border-[#99FFE4]/5 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-20 -right-20 w-64 h-64 md:w-80 md:h-80 rounded-full border-[24px] border-[#0033FF]/15 pointer-events-none"
        />
      </div>
    </div>
  );
};
