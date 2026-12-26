'use client';

interface EstatesLogoProps {
  className?: string;
  variant?: 'light' | 'dark' | 'auto';
  showSubtitle?: boolean;
}

/**
 * Dedicated Brand Logo for estates.madco.in
 * Clean, modern typographic branding lockup.
 */
export function EstatesLogo({
  className = '',
  variant = 'auto',
  showSubtitle = true,
}: EstatesLogoProps) {
  return (
    <div className={`flex flex-col text-left leading-none group select-none ${className}`}>
      <div className="flex items-center gap-2">
        <span className="font-display font-black text-lg sm:text-xl md:text-2xl tracking-tight text-white group-hover:text-sky-300 transition-colors">
          MADCO
        </span>
        <span className="text-[11px] sm:text-xs font-mono font-bold tracking-widest uppercase text-white px-2 py-0.5 rounded-md bg-black/35 border border-white/40">
          ESTATES
        </span>
      </div>
      {showSubtitle && (
        <span className="hidden lg:block text-[10px] font-mono tracking-widest text-white/80 group-hover:text-white transition-colors mt-1">
          estates.madco.in · 360° SPATIAL
        </span>
      )}
    </div>
  );
}
