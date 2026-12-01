import React from 'react';
import { ChevronRight } from 'lucide-react';

interface Genre {
  id: string;
  name: string;
  bg: string;
  gradient: string;
  bgImage?: string;
}

const GENRES: Genre[] = [
  { id: 'rock', name: 'Rock', bg: '#2563EB', gradient: 'from-[#1D4ED8] to-[#3B82F6]' },
  { id: 'electronic', name: 'Electronic', bg: '#7C3AED', gradient: 'from-[#6D28D9] to-[#8B5CF6]' },
  { id: 'alternative', name: 'Alternative', bg: '#1E40AF', gradient: 'from-[#1E3A8A] to-[#2563EB]' },
  { id: 'pop', name: 'Pop', bg: '#E11D48', gradient: 'from-[#BE123C] to-[#F43F5E]' },
  { id: 'indie', name: 'Indie', bg: '#0D9488', gradient: 'from-[#0F766E] to-[#14B8A6]' },
  { id: 'metal', name: 'Metal', bg: '#047857', gradient: 'from-[#065F46] to-[#059669]' },
  { id: 'jazz', name: 'Jazz', bg: '#DB2777', gradient: 'from-[#BE185D] to-[#EC4899]' },
  { id: 'ambient', name: 'Ambient', bg: '#0F766E', gradient: 'from-[#115E59] to-[#0D9488]' },
  { id: 'folk', name: 'Folk', bg: '#C026D3', gradient: 'from-[#A21CAF] to-[#D946EF]' },
  { id: 'punk', name: 'Punk', bg: '#D97706', gradient: 'from-[#B45309] to-[#F59E0B]' },
  { id: 'hard-rock', name: 'Hard Rock', bg: '#0284C7', gradient: 'from-[#0369A1] to-[#38BDF8]' },
  { id: 'black-metal', name: 'Black Metal', bg: '#991B1B', gradient: 'from-[#7F1D1D] to-[#B91C1C]' },
  { id: 'singer-songwriter', name: 'Singer & Songwriter', bg: '#0033FF', gradient: 'from-[#0022AA] to-[#2563EB]' },
  { id: 'dance', name: 'Dance', bg: '#EA580C', gradient: 'from-[#C2410C] to-[#FB923C]' },
  { id: 'death-metal', name: 'Death Metal', bg: '#14532D', gradient: 'from-[#052E16] to-[#166534]' },
  { id: 'hip-hop', name: 'Hip-Hop', bg: '#CA8A04', gradient: 'from-[#A16207] to-[#EAB308]' },
];

interface GenreSectionProps {
  onSelectGenre: (genreName: string) => void;
}

export const GenreSection: React.FC<GenreSectionProps> = ({ onSelectGenre }) => {
  return (
    <section className="my-10">
      {/* Header with Chevron (matching user screenshot) */}
      <div className="flex items-center gap-1.5 mb-4 px-1 cursor-pointer group">
        <h2 className="text-xl md:text-2xl font-bold tracking-tight text-[#F4F4F5] group-hover:underline font-['Plus_Jakarta_Sans']">
          Genres
        </h2>
        <ChevronRight className="w-5 h-5 text-[#8F8F99] group-hover:text-[#F4F4F5] transition-colors" />
      </div>

      {/* Grid of Solid Aesthetic Genre Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4">
        {GENRES.map((genre) => (
          <div
            key={genre.id}
            onClick={() => onSelectGenre(genre.name)}
            style={{ backgroundColor: genre.bg }}
            className={`group relative h-20 sm:h-28 rounded-xl overflow-hidden shadow-md cursor-pointer transition-all duration-200 hover:brightness-110 active:brightness-95 flex items-center justify-center p-3 sm:p-4`}
          >
            {/* Subtle photographic / acoustic texture underlay */}
            <div
              className={`absolute inset-0 bg-gradient-to-br ${genre.gradient} opacity-90`}
            />

            {/* Subtle diagonal soundwave overlay */}
            <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

            {/* Centered Bold Genre Name */}
            <span className="relative z-10 text-base sm:text-lg font-bold text-white tracking-tight drop-shadow-sm">
              {genre.name}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};
