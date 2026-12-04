import React from 'react';
import { FileText, ShieldCheck, Award, FileCheck2 } from 'lucide-react';

export interface ReportsHeroProps {
  onHomeClick: () => void;
  homeLabel: string;
  reportsLabel: string;
  publishedCount: number;
  lang: 'mr' | 'en';
}

export const ReportsHero: React.FC<ReportsHeroProps> = ({
  onHomeClick,
  homeLabel,
  reportsLabel,
  publishedCount,
  lang,
}) => {
  return (
    <section className="bg-gradient-to-b from-[#061A3C] via-[#0A2540] to-[#0D2D4D] text-white pt-10 pb-16 px-4 sm:px-6 lg:px-8 border-b border-slate-700/50 shadow-md">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="text-xs text-slate-300 flex items-center gap-2 font-sans flex-wrap">
          <button
            onClick={onHomeClick}
            className="hover:text-amber-300 transition-colors cursor-pointer"
          >
            {homeLabel}
          </button>
          <span className="text-slate-500">/</span>
          <span className="text-amber-400 font-semibold">{reportsLabel}</span>
        </nav>

        {/* Institutional Trust Badges */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 max-w-full px-3 py-1 rounded-xl sm:rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
            <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
            <span className="break-words">{lang === 'mr' ? 'अधिकृत अहवाल व पारदर्शकता' : 'Official Reports & Disclosures'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 max-w-full px-3 py-1 rounded-xl sm:rounded-full text-xs font-medium bg-blue-500/20 text-blue-200 border border-blue-400/30">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-300 shrink-0" />
            <span className="break-words">NITI Aayog: MH/2023/0364941</span>
          </span>
          <span className="inline-flex items-center gap-1.5 max-w-full px-3 py-1 rounded-xl sm:rounded-full text-xs font-medium bg-white/10 text-slate-200 border border-white/10">
            <Award className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="break-words">Reg: F-0008544/AURANGABAD</span>
          </span>
        </div>

        {/* Heading and Sacred Motto */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-3xl space-y-2">
            <p className="text-amber-400/90 font-serif text-sm tracking-wide">
              ॥ सेवेची पावले, परिवर्तनाची दिशा ॥
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-white tracking-normal leading-tight">
              {lang === 'mr' ? 'वार्षिक अहवाल व दस्तऐवज' : 'Annual Reports & Public Disclosures'}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 font-sans leading-relaxed">
              {lang === 'mr'
                ? 'संस्थेचे वार्षिक कार्य अहवाल, शैक्षणिक प्रगती आढावा, सामाजिक उपक्रम परीक्षण आणि पारदर्शकता दस्तऐवज.'
                : 'Official annual activity summaries, educational evaluations, and public governance disclosures published for stakeholders.'}
            </p>
          </div>

          {/* Document Count Metric Chip */}
          <div className="flex items-center gap-3 shrink-0 self-start lg:self-auto bg-slate-900/80 border border-slate-700/80 px-4 py-3 rounded-2xl shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center border border-amber-400/30">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-serif font-bold text-white">
                {publishedCount} {lang === 'mr' ? 'दस्तऐवज' : 'Documents'}
              </div>
              <div className="text-xs text-slate-400 font-sans">
                {lang === 'mr' ? 'अधिकृतपणे प्रकाशित' : 'Officially Published'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
