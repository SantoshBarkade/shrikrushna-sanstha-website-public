import React from 'react';

interface SansthaLogoProps {
  variant?: 'horizontal' | 'symbol' | 'compact' | 'white' | 'hero-badge';
  lang?: 'mr' | 'en';
  className?: string;
  showRegBadge?: boolean;
  regNo?: string;
  compact?: boolean;
  bare?: boolean;
}

/**
 * Official Brand Emblem & Logo of
 * श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था
 * SHRIKRUSHNA SANSKRUTIK VA GRAMIN VIKAS SANSTHA
 * Nadarpur, Tahsil Kannad, Dist. Chhatrapati Sambhajinagar, Maharashtra
 * Reg. No.: Ek 14668 (A) | रजि. नं.: एक 14668 (औ)
 * Source of truth: Client's registered official mark.
 */
export const SansthaEmblemSvg: React.FC<{
  size?: number;
  darkBg?: boolean;
  className?: string;
}> = ({ size = 48, darkBg = false, className = '' }) => {
  const redColor = darkBg ? '#FF4D5E' : '#FD2336';
  const blueColor = darkBg ? '#38BDF8' : '#065FB0';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
      role="img"
      aria-label="Shrikrushna Sanskrutik va Gramin Vikas Sanstha Official Emblem"
    >
      {/* Red Roof with Chimney */}
      <path
        d="M 17 44 L 17 26 L 27 26 L 27 34 L 50 14 L 83 40 L 73 48 L 50 30 L 26 50 Z"
        fill={redColor}
      />
      {/* Blue Foundation / Lower Chevron */}
      <path
        d="M 17 56 L 50 83 L 83 56 L 83 72 L 50 98 L 17 72 Z"
        fill={blueColor}
      />
      {/* 4 Center Window Panes matching Reference Image 2 */}
      {/* Top Left Window (Blue) */}
      <rect x="40" y="44" width="8" height="8" rx="0.5" fill={blueColor} />
      {/* Bottom Left Window (Dark Charcoal / Black) */}
      <rect x="40" y="55" width="8" height="8" rx="0.5" fill={darkBg ? '#E2E8F0' : '#222222'} />
      {/* Right Windows (Red) */}
      <rect x="52" y="44" width="8" height="8" rx="0.5" fill={redColor} />
      <rect x="52" y="55" width="8" height="8" rx="0.5" fill={redColor} />
    </svg>
  );
};

export const SansthaLogo: React.FC<SansthaLogoProps> = ({
  variant = 'horizontal',
  lang = 'mr',
  className = '',
  showRegBadge = false,
  regNo,
  compact = false,
  bare = false,
}) => {
  if (variant === 'symbol') {
    return (
      <div className={`inline-flex items-center justify-center shrink-0 ${className}`}>
        <img
          src="/logo-symbol.png"
          alt="Shrikrushna Sanstha Official Symbol"
          width={40}
          height={40}
          className="h-10 w-auto object-contain"
          decoding="async"
          onError={(e) => {
            // Fallback to SVG emblem if image fails
            e.currentTarget.style.display = 'none';
          }}
        />
        <SansthaEmblemSvg size={40} className="hidden only:block" />
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        className={`w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center shadow-xs p-1 ${className}`}
      >
        <SansthaEmblemSvg size={32} />
      </div>
    );
  }

  const isWhite = variant === 'white';
  const isHeaderLockup = !isWhite && !showRegBadge;
  const titleColor = isWhite ? 'text-white' : isHeaderLockup ? 'text-[#123D35]' : 'text-[#065096]';
  const subtitleColor = isWhite ? 'text-slate-300' : 'text-[#64748B]';
  const titleSize = isWhite
    ? compact
      ? 'text-[13px] min-[375px]:text-[14.5px] sm:text-[15.5px] lg:text-[17.5px] leading-[1.46]'
      : 'text-base sm:text-lg xl:text-[19px]'
    : showRegBadge
    ? 'text-base sm:text-xl md:text-2xl'
    : 'text-[11.5px] min-[360px]:text-[12.5px] sm:text-[14px] md:text-[14.5px] lg:text-[15px] xl:text-[16px]';

  return (
    <div
      className={`inline-flex items-center ${
        isHeaderLockup ? 'gap-2 sm:gap-2.5' : 'gap-2.5 sm:gap-3.5'
      } select-none max-w-full min-w-0 ${className}`}
    >
      <div className="shrink-0 flex items-center justify-center">
        {isWhite ? (
          bare ? (
            <SansthaEmblemSvg
              size={compact ? 38 : 46}
              className={`${
                compact ? 'w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10' : ''
              } drop-shadow-[0_2px_8px_rgba(4,12,10,0.72)]`}
            />
          ) : (
            <div
              className={`${
                compact ? 'p-1.5 rounded-xl' : 'p-1.5 rounded-xl'
              } bg-white/12 backdrop-blur-xs border border-[#C69A43]/40 shadow-md`}
            >
              <SansthaEmblemSvg
                size={compact ? 38 : 46}
                darkBg
                className={compact ? 'w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10' : undefined}
              />
            </div>
          )
        ) : (
          <SansthaEmblemSvg
            size={showRegBadge ? 54 : 38}
            className={`shrink-0 ${
              showRegBadge
                ? 'w-11 h-11 sm:w-[54px] sm:h-[54px]'
                : 'w-7 h-7 min-[360px]:w-8 min-[360px]:h-8 lg:w-9 lg:h-9'
            }`}
          />
        )}
      </div>

      {isHeaderLockup && (
        <span
          aria-hidden="true"
          className="shrink-0 w-[1.5px] self-stretch min-h-[24px] sm:min-h-[30px] my-0.5 bg-[#C69A43]/80 rounded-full"
        />
      )}

      <div className="flex flex-col justify-center min-w-0">
        {lang === 'mr' ? (
          isHeaderLockup ? (
            <>
              <span
                className={`font-serif font-bold leading-[1.42] pt-[2px] tracking-normal ${titleColor} ${titleSize} break-words`}
              >
                <span className="block whitespace-nowrap">श्रीकृष्ण सांस्कृतिक व</span>
                <span className="block whitespace-nowrap">ग्रामीण विकास संस्था</span>
              </span>
              <span
                className={`hidden md:block font-sans font-normal leading-[1.35] ${subtitleColor} text-[9px] min-[1360px]:text-[10px] mt-0.5 whitespace-nowrap`}
              >
                नादरपूर, ता. कन्नड, जि. छत्रपती संभाजीनगर, महाराष्ट्र
              </span>
            </>
          ) : (
            <>
              <span
                className={`font-serif font-bold ${isWhite ? 'leading-[1.46] pt-[2px]' : 'leading-[1.42] pt-[1px]'} tracking-normal ${titleColor} ${titleSize}`}
              >
                श्रीकृष्ण सांस्कृतिक व
              </span>
              <span
                className={`font-serif font-bold ${isWhite ? 'leading-[1.46]' : 'leading-[1.42]'} tracking-normal ${titleColor} ${titleSize}`}
              >
                ग्रामीण विकास संस्था
              </span>
              <span
                className={`font-sans font-medium leading-[1.45] ${subtitleColor} ${
                  showRegBadge
                    ? 'text-xs sm:text-sm mt-1'
                    : isWhite
                    ? compact
                      ? 'text-[10.5px] min-[375px]:text-[11px] sm:text-xs mt-0.5 text-[#FAF7F0]/90'
                      : 'text-[11.5px] sm:text-xs mt-1'
                    : 'hidden sm:block text-[11px] sm:text-xs mt-0.5 truncate'
                }`}
              >
                नादरपूर, ता. कन्नड, जि. छत्रपती संभाजीनगर, महाराष्ट्र
              </span>
              {showRegBadge && (
                <div className="mt-1.5 inline-flex items-center self-start px-2.5 py-0.5 rounded-md bg-[#065096] text-white text-[11px] font-semibold shadow-2xs">
                  {regNo || (lang === 'mr' ? 'रजि. नं.: एक १४६६८ (औ)' : 'Reg. No.: Ek 14668 (A)')}
                </div>
              )}
            </>
          )
        ) : isHeaderLockup ? (
          <>
            <span
              className={`font-serif font-bold leading-[1.35] pt-[1px] tracking-normal ${titleColor} text-[12.5px] min-[360px]:text-[13px] md:hidden break-words`}
            >
              Shrikrushna Sanstha
            </span>
            <span
              className={`hidden md:block font-serif font-bold leading-[1.28] pt-[1px] tracking-tight ${titleColor} text-[12px] min-[1200px]:text-[13px] xl:text-[13.5px] uppercase`}
            >
              <span className="block whitespace-nowrap">Shrikrushna Sanskrutik va</span>
              <span className="block whitespace-nowrap">Gramin Vikas Sanstha</span>
            </span>
            <span
              className={`hidden md:block font-sans font-normal leading-[1.32] ${subtitleColor} text-[9px] min-[1360px]:text-[9.5px] mt-0.5 whitespace-nowrap`}
            >
              Nadarpur, Tq. Kannad, Chh. Sambhajinagar
            </span>
          </>
        ) : (
          <>
            <span
              className={`font-serif font-bold leading-tight uppercase tracking-tight ${titleColor} ${
                isWhite
                  ? compact
                    ? 'text-[11.5px] min-[375px]:text-xs sm:text-sm xl:text-[15px]'
                    : 'text-xs sm:text-sm xl:text-[15px]'
                  : showRegBadge
                  ? 'text-sm sm:text-lg md:text-xl'
                  : 'text-[10px] sm:text-sm xl:text-[14.5px]'
              }`}
            >
              SHRIKRUSHNA SANSKRUTIK VA
            </span>
            <span
              className={`font-serif font-bold leading-tight uppercase tracking-tight ${titleColor} ${
                isWhite
                  ? compact
                    ? 'text-[11.5px] min-[375px]:text-xs sm:text-sm xl:text-[15px]'
                    : 'text-xs sm:text-sm xl:text-[15px]'
                  : showRegBadge
                  ? 'text-sm sm:text-lg md:text-xl'
                  : 'text-[10px] sm:text-sm xl:text-[14.5px]'
              }`}
            >
              GRAMIN VIKAS SANSTHA
            </span>
            <span
              className={`font-sans font-medium leading-[1.35] ${subtitleColor} ${
                showRegBadge
                  ? 'text-[11px] sm:text-xs mt-1'
                  : isWhite
                  ? compact
                    ? 'text-[10px] min-[375px]:text-[10.5px] sm:text-xs mt-0.5 text-[#F8F5EC]/85'
                    : 'text-[11.5px] sm:text-xs mt-1'
                  : 'hidden sm:block text-[10px] sm:text-[11px] mt-0.5 truncate'
              }`}
            >
              Nadarpur, Tahsil Kannad, Dist. Chhatrapati Sambhajinagar, Maharashtra
            </span>
            {showRegBadge && (
              <div className="mt-1.5 inline-flex items-center self-start px-2.5 py-0.5 rounded-md bg-[#065096] text-white text-[11px] font-semibold shadow-2xs">
                {regNo || 'Reg. No.: Ek 14668 (A)'}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
