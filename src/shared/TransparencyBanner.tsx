import React from 'react';

export interface TransparencyBannerProps {
  variant?: 'slate' | 'navy' | 'navy-reverse';
  icon?: React.ReactNode;
  kicker: React.ReactNode;
  heading: React.ReactNode;
  description: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export const TransparencyBanner: React.FC<TransparencyBannerProps> = ({
  variant = 'slate',
  icon,
  kicker,
  heading,
  description,
  children,
  actions,
  className = '',
}) => {
  const actionContent = actions || children;

  if (variant === 'navy' || variant === 'navy-reverse') {
    const isReverse = variant === 'navy-reverse';
    const borderClass = isReverse ? 'border-blue-800/50' : 'border-slate-700';
    const gradientClass = isReverse
      ? 'from-blue-900 to-[#061A3C]'
      : 'from-[#061A3C] to-blue-900';
    const descColorClass = isReverse ? 'text-blue-200' : 'text-slate-300';

    return (
      <section
        className={`bg-gradient-to-r ${gradientClass} rounded-2xl p-6 sm:p-8 text-white shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 border ${borderClass} ${className}`.trim()}
      >
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase tracking-wider">
            {icon}
            <span>{kicker}</span>
          </span>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-white">
            {heading}
          </h2>
          <p className={`text-xs sm:text-sm ${descColorClass} font-sans max-w-2xl leading-relaxed`}>
            {description}
          </p>
        </div>
        {actionContent}
      </section>
    );
  }

  return (
    <section
      className={`bg-gradient-to-r from-slate-900 via-[#061A3C] to-slate-900 rounded-2xl p-6 sm:p-8 text-white border border-amber-500/20 shadow-lg space-y-4 ${className}`.trim()}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold uppercase tracking-wider">
            {icon}
            <span>{kicker}</span>
          </div>
          <h3 className="text-lg sm:text-xl font-serif font-bold text-white">
            {heading}
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {description}
          </p>
        </div>

        {actionContent && (
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {actionContent}
          </div>
        )}
      </div>
    </section>
  );
};
