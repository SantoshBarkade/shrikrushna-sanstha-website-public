import React from 'react';
import { ChevronRight } from 'lucide-react';

export interface PageHeroBreadcrumb {
  homeLabel: string;
  onHomeClick: () => void;
  currentLabel: string;
}

export interface PageHeroProps {
  variant?: 'grid' | 'geometry';
  breadcrumb?: PageHeroBreadcrumb;
  badge?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  extra?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export const PageHero: React.FC<PageHeroProps> = ({
  variant = 'grid',
  breadcrumb,
  badge,
  title,
  subtitle,
  extra,
  children,
  className = '',
}) => {
  if (variant === 'geometry') {
    return (
      <section
        className={`relative overflow-hidden bg-gradient-to-b from-[#061A3C] via-[#0A2540] to-[#0D2E4D] text-white py-9 sm:py-16 lg:py-20 border-b border-slate-800 shadow-inner ${className}`.trim()}
      >
        {/* Subtle Decorative Geometry */}
        <div className="absolute inset-0 opacity-15 pointer-events-none">
          <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-gradient-to-br from-blue-500/30 to-transparent blur-3xl" />
          <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-gradient-to-tl from-amber-400/20 to-transparent blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {badge}

          <div className="max-w-4xl space-y-3">
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-serif font-bold tracking-normal text-white leading-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm sm:text-base lg:text-lg text-slate-300 leading-relaxed font-sans font-normal max-w-3xl">
                {subtitle}
              </p>
            )}
            {extra}
          </div>

          {children}
        </div>
      </section>
    );
  }

  return (
    <section
      className={`relative bg-gradient-to-b from-[#061A3C] via-[#0A2540] to-[#0D3156] text-white pt-8 pb-12 sm:pt-10 sm:pb-16 lg:pb-20 px-4 sm:px-6 lg:px-8 border-b border-amber-500/20 shadow-lg overflow-hidden ${className}`.trim()}
    >
      {/* Subtle Architectural Grid Pattern Overlay */}
      <div
        className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none"
        aria-hidden="true"
      />

      {/* Ambient Glows */}
      <div
        className="absolute -top-24 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-24 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto relative z-10 space-y-5 sm:space-y-8">
        {breadcrumb && (
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm text-slate-300">
            <button
              onClick={breadcrumb.onHomeClick}
              className="hover:text-amber-400 transition-colors cursor-pointer flex items-center gap-1 font-medium"
            >
              <span>{breadcrumb.homeLabel}</span>
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-amber-400 font-semibold" aria-current="page">
              {breadcrumb.currentLabel}
            </span>
          </nav>
        )}

        <div className="space-y-4 max-w-4xl">
          {badge}

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-serif font-bold text-white tracking-normal leading-tight">
            {title}
          </h1>

          {subtitle && (
            <p className="text-sm sm:text-base lg:text-lg text-slate-200 leading-relaxed font-sans max-w-3xl">
              {subtitle}
            </p>
          )}

          {extra}
        </div>

        {children}
      </div>
    </section>
  );
};
