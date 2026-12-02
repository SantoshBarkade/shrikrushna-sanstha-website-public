import React from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { Calendar, CheckCircle2, X, ShieldCheck, ChevronRight, ArrowRight } from 'lucide-react';
import { TransparencyBanner } from '../../shared/TransparencyBanner';
import { useNewsFilters } from './useNewsFilters';
import { NewsHero } from './NewsHero';
import { NewsFilters } from './NewsFilters';
import { EventCard } from './EventCard';
import { AnnouncementCard } from './AnnouncementCard';
import { NewsDetailModal } from './NewsDetailModal';

export const NewsView: React.FC = () => {
  const { state, setCurrentRoute, lang, t } = useSanstha();

  const {
    filterType,
    setFilterType,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    activeModalItem,
    setActiveModalItem,
    shareToast,
    setShareToast,
    publishedEvents,
    publishedAnnouncements,
    totalPublishedCount,
    upcomingCount,
    completedCount,
    availableCategories,
    filteredEvents,
    filteredAnnouncements,
    totalFilteredCount,
    handleShare,
    resetFilters,
  } = useNewsFilters(state.events || [], state.announcements || [], lang);

  return (
    <div className="min-h-screen bg-[#FDFCF9] pb-24 font-sans text-slate-800">
      {/* Toast Notification */}
      {shareToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-slate-900 text-white px-5 py-3.5 rounded-xl shadow-2xl border border-slate-700 text-xs sm:text-sm animate-fade-in"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{shareToast}</span>
          <button
            onClick={() => setShareToast(null)}
            className="ml-2 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hero Header Section */}
      <NewsHero
        onHomeClick={() => setCurrentRoute('home')}
        homeLabel={t.nav.home}
        totalPublishedCount={totalPublishedCount}
        upcomingCount={upcomingCount}
        completedCount={completedCount}
        lang={lang}
      />

      {/* Main Content & Interactive Controls Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-8 relative z-20 space-y-8">
        {/* Interactive Filter & Search Control Panel */}
        <NewsFilters
          filterType={filterType}
          onFilterTypeChange={setFilterType}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          availableCategories={availableCategories}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          totalPublishedCount={totalPublishedCount}
          eventsCount={publishedEvents.length}
          announcementsCount={publishedAnnouncements.length}
          lang={lang}
        />

        {/* Content Stream (Events & Announcements) */}
        <div className="space-y-6">
          {/* Render Filtered Events */}
          {filteredEvents.map((evt) => (
            <EventCard
              key={`evt-${evt.id}`}
              event={evt}
              lang={lang}
              onViewDetails={(event) => setActiveModalItem({ kind: 'event', data: event })}
              onShare={(title) => handleShare('event', title)}
            />
          ))}

          {/* Render Filtered Announcements */}
          {filteredAnnouncements.map((item) => (
            <AnnouncementCard
              key={`ann-${item.id}`}
              announcement={item}
              lang={lang}
              upcomingBadgeLabel={t.newsSection.upcomingBadge}
              completedBadgeLabel={t.newsSection.completedBadge}
              onViewDetails={(announcement) =>
                setActiveModalItem({ kind: 'announcement', data: announcement })
              }
              onShare={(title) => handleShare('announcement', title)}
            />
          ))}

          {/* Empty State */}
          {totalFilteredCount === 0 && (
            <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-300 p-8 shadow-xs space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto shadow-xs">
                <Calendar className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-serif font-bold text-slate-900">
                  {lang === 'mr'
                    ? 'या निकषानुसार कोणतीही नोंद आढळली नाही'
                    : 'No matching news or events found'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                  {searchQuery || selectedCategory !== 'सर्व' || filterType !== 'all'
                    ? lang === 'mr'
                      ? 'कृपया शोध शब्द तपासा किंवा निवडलेले फिल्टर्स रीसेट करा.'
                      : 'Please check your search keyword or reset the active filters.'
                    : lang === 'mr'
                    ? 'नवीन कार्यक्रम किंवा सूचना अधिकृतपणे प्रकाशित झाल्यानंतर येथे उपलब्ध होतील.'
                    : 'New events and announcements will be listed here once officially published.'}
                </p>
              </div>

              {(searchQuery || selectedCategory !== 'सर्व' || filterType !== 'all') && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#061A3C] text-white rounded-xl text-xs sm:text-sm font-semibold hover:bg-[#0A2540] transition-colors cursor-pointer shadow-xs"
                  >
                    <span>{lang === 'mr' ? 'सर्व नोंदी पुन्हा पाहा' : 'Reset All Filters'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Institutional Transparency & Notice Commitment Banner */}
        <TransparencyBanner
          icon={<ShieldCheck className="w-4 h-4" />}
          kicker={
            lang === 'mr'
              ? 'अधिकृत सूचना व लोकसहभाग वचनबद्धता'
              : 'Official Public Notices & Community Engagement'
          }
          heading={
            lang === 'mr'
              ? '॥ सेवेची पावले, परिवर्तनाची दिशा ॥'
              : 'Steps of Service, Direction of Transformation'
          }
          description={
            lang === 'mr'
              ? 'संस्थेमार्फत आयोजित सर्व शिबिरे, बाल विद्यालय प्रवेश व सामाजिक उपक्रमांचे आयोजन स्थानिक ग्रामपंचायती, आरोग्य विभाग आणि शिक्षण विभागाच्या मार्गदर्शनाखाली पारदर्शकतेने केले जाते.'
              : 'All camps, Bal Vidyalaya admissions, and community programs are conducted transparently in close coordination with local Gram Panchayats and official departments.'
          }
          actions={
            <>
              <button
                type="button"
                onClick={() => setCurrentRoute('reports')}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer flex items-center gap-1.5"
              >
                <span>{lang === 'mr' ? 'वार्षिक अहवाल पाहा' : 'View Reports'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentRoute('contact')}
                className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-900 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-sm flex items-center gap-1.5"
              >
                <span>{lang === 'mr' ? 'संस्थेशी संपर्क साधा' : 'Contact Us'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          }
        />
      </div>

      {/* Accessible Interactive Details Modal Dialog */}
      <NewsDetailModal
        activeModalItem={activeModalItem}
        onClose={() => setActiveModalItem(null)}
        onShare={handleShare}
        lang={lang}
      />
    </div>
  );
};

export default NewsView;
