import React from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { ShieldCheck, ChevronRight } from 'lucide-react';
import { TransparencyBanner } from '../../shared/TransparencyBanner';
import { useReportsFilters } from './useReportsFilters';
import { ReportsHero } from './ReportsHero';
import { ReportsNotice } from './ReportsNotice';
import { ReportsFilters } from './ReportsFilters';
import { ReportsGrid } from './ReportsGrid';
import { ReportDetailModal } from './ReportDetailModal';

export const ReportsView: React.FC = () => {
  const { state, setCurrentRoute, lang, t } = useSanstha();

  const publishedReports = state.reports.filter((r) => r.published);

  const {
    downloadNotice,
    setDownloadNotice,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    selectedReport,
    setSelectedReport,
    availableCategories,
    filteredReports,
    handleDownload,
    resetFilters,
  } = useReportsFilters(publishedReports, lang);

  const hasActiveFilters = Boolean(searchQuery || selectedCategory !== 'सर्व');

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Institutional Breadcrumb & Header Section */}
      <ReportsHero
        onHomeClick={() => setCurrentRoute('home')}
        homeLabel={t.nav.home}
        reportsLabel={t.nav.reports}
        publishedCount={publishedReports.length}
        lang={lang}
      />

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
        {/* Download Availability Toast / Notification */}
        <ReportsNotice
          notice={downloadNotice}
          onDismiss={() => setDownloadNotice(null)}
          lang={lang}
        />

        {/* Search & Filter Controls */}
        <ReportsFilters
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          availableCategories={availableCategories}
          publishedReports={publishedReports}
          onResetFilters={resetFilters}
          lang={lang}
        />

        {/* Document Cards Listing */}
        <ReportsGrid
          reports={filteredReports}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={resetFilters}
          onViewDetails={setSelectedReport}
          onDownload={handleDownload}
          downloadLabel={t.reportsSection.downloadBtn}
          lang={lang}
        />

        {/* Institutional Transparency Commitment Banner */}
        <TransparencyBanner
          variant="navy"
          icon={<ShieldCheck className="w-4 h-4" />}
          kicker={lang === 'mr' ? 'सार्वजनिक उत्तरदायित्व' : 'Public Accountability'}
          heading={
            lang === 'mr'
              ? 'संस्थेची आर्थिक व सामाजिक पारदर्शकता कटिबद्धता'
              : 'Commitment to Governance & Financial Integrity'
          }
          description={
            lang === 'mr'
              ? 'संस्थेचे सर्व उपक्रम व निधी वापर शासन नियम आणि धर्मादाय सह-आयुक्त नियमांनुसार पारदर्शकपणे लेखापरीक्षित केले जातात.'
              : 'All community initiatives and statutory audits are maintained in strict accordance with the Bombay Public Trusts Act, 1950 and NITI Aayog norms.'
          }
          actions={
            <button
              onClick={() => setCurrentRoute('contact')}
              className="inline-flex items-center gap-2 px-5 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl text-sm transition-all cursor-pointer shadow-md shrink-0 self-start sm:self-auto"
            >
              <span>{lang === 'mr' ? 'माहितीसाठी संपर्क साधा' : 'Contact for Inquiries'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          }
        />
      </div>

      {/* Document Details Modal Dialog */}
      <ReportDetailModal
        report={selectedReport}
        onClose={() => setSelectedReport(null)}
        onDownload={handleDownload}
        downloadLabel={t.reportsSection.downloadBtn}
        lang={lang}
      />
    </div>
  );
};

export default ReportsView;
