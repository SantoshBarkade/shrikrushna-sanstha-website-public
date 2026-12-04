import React from 'react';
import {
  Mail, Users, CheckCircle2, Newspaper, Image as ImageIcon,
  FileText, Phone, Calendar, HelpCircle, ChevronRight, Eye, EyeOff,
  Landmark, Video,
} from 'lucide-react';
import { useSanstha } from '../../context/SansthaContext';
import { InquiryCounts, VolunteerCounts } from '../../types';
import { AdminProfile } from '../../api';
import { AdminTab } from '../shared/types';
import { formatEventDate } from '../../utils/dateFormatter';
import { getEventPhase } from '../../utils/eventPhase';

export interface DashboardTabProps {
  lang: 'mr' | 'en';
  handleTabSwitch: (tab: AdminTab) => void;
  inquiryCounts: InquiryCounts;
  volunteerCounts: VolunteerCounts;
  adminProfile?: AdminProfile | null;
}

interface RecentItem {
  id: string;
  type: 'news' | 'event';
  title: string;
  date: string;
  published: boolean;
  targetTab: AdminTab;
  phase?: string;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  lang, handleTabSwitch, inquiryCounts, volunteerCounts, adminProfile,
}) => {
  const { state } = useSanstha();
  const adminName = adminProfile?.full_name || adminProfile?.username || '';
  const greeting = lang === 'mr'
    ? adminName ? `नमस्कार, ${adminName}!` : 'नमस्कार!'
    : adminName ? `Welcome, ${adminName}!` : 'Welcome!';

  const todayFormatted = (() => {
    try {
      return new Intl.DateTimeFormat(lang === 'mr' ? 'mr-IN' : 'en-IN', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      }).format(new Date());
    } catch {
      return new Date().toLocaleDateString();
    }
  })();

  const unreadMessages = inquiryCounts.unread || 0;
  const newVolunteers = volunteerCounts.new || 0;
  const allCaughtUp = unreadMessages === 0 && newVolunteers === 0;

  const recentItems: RecentItem[] = [
    ...(state.announcements || []).map((a) => ({
      id: a.id,
      type: 'news' as const,
      title: lang === 'mr' ? (a.title || a.titleEn || '') : (a.titleEn || a.title || ''),
      date: a.date || '',
      published: a.published !== false,
      targetTab: 'news' as AdminTab,
    })),
    ...(state.events || []).map((e) => ({
      id: e.id,
      type: 'event' as const,
      title: lang === 'mr' ? (e.title || e.titleEn || '') : (e.titleEn || e.title || ''),
      date: e.startDate || '',
      published: e.published !== false,
      targetTab: 'events' as AdminTab,
      phase: getEventPhase(e),
    })),
  ].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 5);

  const quickActions = [
    {
      tab: 'news' as AdminTab,
      icon: Newspaper,
      titleMr: 'नवीन बातमी जोडा', titleEn: 'Add News',
      subMr: 'बातम्या', subEn: 'News',
      descMr: 'वेबसाइटवर नवी बातमी प्रकाशित करा.',
      descEn: 'Publish news updates to the website.',
    },
    {
      tab: 'gallery' as AdminTab,
      icon: ImageIcon,
      titleMr: 'फोटो अपलोड करा', titleEn: 'Upload Photos',
      subMr: 'छायाचित्रे', subEn: 'Photos',
      descMr: 'कार्यक्रमांचे व उपक्रमांचे नवीन फोटो गॅलरीत जोडा.',
      descEn: 'Add event photos to the public gallery.',
    },
    {
      tab: 'videos' as AdminTab,
      icon: Video,
      titleMr: 'व्हिडिओ जोडा / व्यवस्थापित करा', titleEn: 'Add / Manage Videos',
      subMr: 'व्हिडिओ', subEn: 'Videos',
      descMr: 'YouTube, बाह्य लिंक किंवा MP4 व्हिडिओ फाइल प्रकाशित करा.',
      descEn: 'Publish YouTube, external links, or MP4 video uploads.',
    },
    {
      tab: 'schemes' as AdminTab,
      icon: Landmark,
      titleMr: 'शासकीय योजना व्यवस्थापित करा', titleEn: 'Manage Government Schemes',
      subMr: 'शासकीय योजना', subEn: 'Government Schemes',
      descMr: 'शासकीय कल्याणकारी योजना जोडा, संपादित करा किंवा प्रकाशित करा.',
      descEn: 'Add, edit, or publish government welfare schemes.',
    },
    {
      tab: 'reports' as AdminTab,
      icon: FileText,
      titleMr: 'नवीन अहवाल जोडा', titleEn: 'Add Report',
      subMr: 'अहवाल', subEn: 'Reports',
      descMr: 'वार्षिक किंवा आर्थिक अहवालाची माहिती जोडा.',
      descEn: 'Add audit and annual activity reports.',
    },
    {
      tab: 'settings' as AdminTab,
      icon: Phone,
      titleMr: 'फोन / पत्ता बदला', titleEn: 'Change Contact Info',
      subMr: 'संपर्क व संस्था माहिती', subEn: 'Contact & Organisation',
      descMr: 'संस्थेचा फोन नंबर, ईमेल, पत्ता किंवा वेळ अद्ययावत करा.',
      descEn: 'Update phone numbers, email, address, or hours.',
    },
  ];

  return (
    <div className="space-y-8 pb-10">
      {/* a. Greeting */}
      <div className="bg-white p-6 sm:p-7 rounded-2xl border border-[#E2DACB] shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#244A3A]">{greeting}</h1>
            <p className="text-base text-[#55635B] mt-1 font-medium">
              {lang === 'mr'
                ? 'श्रीकृष्ण बहुउद्देशीय सेवाभावी संस्था - प्रशासकीय नियंत्रण कक्ष'
                : 'Shrikrushna Multipurpose Charitable Trust - Admin Dashboard'}
            </p>
          </div>
          <div className="self-start sm:self-auto bg-[#FAF8F3] border border-[#D8CEBE] px-4 py-2 rounded-xl text-sm font-semibold text-[#244A3A]">
            {todayFormatted}
          </div>
        </div>
      </div>

      {/* b. Needs Attention */}
      <section className="space-y-3" aria-labelledby="attention-heading">
        <h2 id="attention-heading" className="text-xl font-serif font-bold text-[#244A3A]">
          {lang === 'mr' ? 'लक्ष द्या' : 'Needs attention'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Messages */}
          <div className={`p-6 rounded-2xl border transition-all ${unreadMessages > 0 ? 'bg-[#FFF9EE] border-[#B58A4A] shadow-xs' : 'bg-white border-[#E2DACB]'}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${unreadMessages > 0 ? 'bg-[#B58A4A] text-white' : 'bg-[#FAF8F3] text-[#7A6B58] border border-[#E2DACB]'}`}>
                  <Mail className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#244A3A]">{lang === 'mr' ? 'नवीन संदेश' : 'New Messages'}</h3>
                  <p className="text-sm text-[#55635B]">
                    {unreadMessages > 0
                      ? (lang === 'mr' ? `${unreadMessages} नवीन संदेश आले आहेत` : `${unreadMessages} new message${unreadMessages > 1 ? 's' : ''}`)
                      : (lang === 'mr' ? 'नवीन संदेश नाहीत' : 'No new messages')}
                  </p>
                </div>
              </div>
              <span className={`text-3xl font-serif font-black ${unreadMessages > 0 ? 'text-[#B58A4A]' : 'text-[#7A6B58]'}`}>
                {unreadMessages}
              </span>
            </div>
            {unreadMessages > 0 && (
              <div className="mt-5 pt-4 border-t border-[#B58A4A]/20">
                <button
                  type="button"
                  onClick={() => handleTabSwitch('inbox')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#244A3A] hover:bg-[#183328] text-white text-base font-bold transition-all shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#244A3A] focus:ring-offset-2 min-h-[48px]"
                >
                  <span>{lang === 'mr' ? 'संदेश पहा' : 'View messages'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Volunteers */}
          <div className={`p-6 rounded-2xl border transition-all ${newVolunteers > 0 ? 'bg-[#FFF9EE] border-[#B58A4A] shadow-xs' : 'bg-white border-[#E2DACB]'}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${newVolunteers > 0 ? 'bg-[#B58A4A] text-white' : 'bg-[#FAF8F3] text-[#7A6B58] border border-[#E2DACB]'}`}>
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#244A3A]">{lang === 'mr' ? 'नवीन स्वयंसेवक अर्ज' : 'New Volunteer Applications'}</h3>
                  <p className="text-sm text-[#55635B]">
                    {newVolunteers > 0
                      ? (lang === 'mr' ? `${newVolunteers} नवीन अर्ज आले आहेत` : `${newVolunteers} new application${newVolunteers > 1 ? 's' : ''}`)
                      : (lang === 'mr' ? 'नवीन अर्ज नाहीत' : 'No new applications')}
                  </p>
                </div>
              </div>
              <span className={`text-3xl font-serif font-black ${newVolunteers > 0 ? 'text-[#B58A4A]' : 'text-[#7A6B58]'}`}>
                {newVolunteers}
              </span>
            </div>
            {newVolunteers > 0 && (
              <div className="mt-5 pt-4 border-t border-[#B58A4A]/20">
                <button
                  type="button"
                  onClick={() => handleTabSwitch('volunteers')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#244A3A] hover:bg-[#183328] text-white text-base font-bold transition-all shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#244A3A] focus:ring-offset-2 min-h-[48px]"
                >
                  <span>{lang === 'mr' ? 'अर्ज पहा' : 'View applications'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {allCaughtUp && (
          <div className="flex items-center gap-3 p-4 bg-[#EAF2ED] border border-[#244A3A]/30 rounded-xl text-[#244A3A]">
            <CheckCircle2 className="w-5 h-5 text-[#244A3A] shrink-0" />
            <p className="text-base font-medium">
              {lang === 'mr'
                ? 'सर्व संदेश आणि अर्ज पाहून झाले आहेत. सध्या काहीही प्रलंबित नाही.'
                : 'All caught up! No pending messages or applications.'}
            </p>
          </div>
        )}
      </section>

      {/* c. Quick Actions */}
      <section className="space-y-3" aria-labelledby="quick-actions-heading">
        <h2 id="quick-actions-heading" className="text-xl font-serif font-bold text-[#244A3A]">
          {lang === 'mr' ? 'जलद कृती' : 'Quick actions'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <button
                key={qa.tab}
                type="button"
                onClick={() => handleTabSwitch(qa.tab)}
                className="p-5 bg-white rounded-2xl border border-[#E2DACB] hover:border-[#244A3A] hover:bg-[#FAF8F3] transition-all text-left flex flex-col justify-between gap-4 shadow-xs group cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#244A3A] focus:ring-offset-2 min-h-[140px]"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="w-12 h-12 rounded-xl bg-[#244A3A] text-[#B58A4A] flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Icon className="w-6 h-6" />
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#7A6B58] group-hover:text-[#244A3A] group-hover:translate-x-1 transition-all" />
                </div>
                <div>
                  <div className="text-base font-bold text-[#244A3A]">{lang === 'mr' ? qa.titleMr : qa.titleEn}</div>
                  <div className="text-xs text-[#7A6B58] font-semibold">{lang === 'mr' ? qa.subMr : qa.subEn}</div>
                  <p className="text-sm text-[#55635B] mt-1.5 leading-snug">{lang === 'mr' ? qa.descMr : qa.descEn}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* d. Recent News and Events */}
      <section className="space-y-3" aria-labelledby="recent-heading">
        <div className="flex items-center justify-between">
          <h2 id="recent-heading" className="text-xl font-serif font-bold text-[#244A3A]">
            {lang === 'mr' ? 'अलीकडील बातम्या व कार्यक्रम' : 'Recent news and events'}
          </h2>
          <span className="text-xs text-[#7A6B58] font-semibold">{lang === 'mr' ? 'शेवटचे ५ घटक' : 'Latest 5 items'}</span>
        </div>
        <div className="bg-white rounded-2xl border border-[#E2DACB] divide-y divide-[#F0ECE2] overflow-hidden shadow-xs">
          {recentItems.length === 0 ? (
            <div className="p-8 text-center text-base text-[#55635B]">
              {lang === 'mr' ? 'अद्याप कोणतीही बातमी किंवा कार्यक्रम जोडलेला नाही.' : 'No news or events added yet.'}
            </div>
          ) : (
            recentItems.map((item) => (
              <button
                key={`${item.type}-${item.id}`}
                type="button"
                onClick={() => handleTabSwitch(item.targetTab)}
                className="w-full p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-[#FAF8F3] transition-colors cursor-pointer group focus:outline-none focus:bg-[#FAF8F3]"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div className="shrink-0 mt-0.5 sm:mt-0">
                    {item.type === 'news' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF8F3] border border-[#D8CEBE] text-xs font-bold text-[#244A3A]">
                        <Newspaper className="w-3.5 h-3.5 text-[#B58A4A]" />
                        <span>{lang === 'mr' ? 'बातमी' : 'News'}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EAF2ED] border border-[#244A3A]/30 text-xs font-bold text-[#244A3A]">
                        <Calendar className="w-3.5 h-3.5 text-[#244A3A]" />
                        <span>{lang === 'mr' ? 'कार्यक्रम' : 'Event'}</span>
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[#244A3A] truncate group-hover:text-[#183328]">
                      {item.title || (lang === 'mr' ? 'शीर्षक उपलब्ध नाही' : 'Untitled')}
                    </h3>
                    <p className="text-xs text-[#7A6B58] mt-0.5">{formatEventDate(item.date, lang)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${item.published ? 'bg-[#EAF2ED] text-[#244A3A]' : 'bg-[#F2ECE1] text-[#7A6B58]'}`}>
                    {item.published ? (
                      <><Eye className="w-3 h-3" /><span>{lang === 'mr' ? 'प्रकाशित' : 'Published'}</span></>
                    ) : (
                      <><EyeOff className="w-3 h-3" /><span>{lang === 'mr' ? 'लपवलेले' : 'Hidden'}</span></>
                    )}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#7A6B58] group-hover:text-[#244A3A] group-hover:translate-x-1 transition-all" />
                </div>
              </button>
            ))
          )}
        </div>
      </section>

      {/* e. Help */}
      <section className="bg-white p-6 sm:p-7 rounded-2xl border border-[#E2DACB] space-y-4 shadow-xs" aria-labelledby="help-heading">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FAF8F3] border border-[#D8CEBE] text-[#244A3A] flex items-center justify-center shrink-0">
            <HelpCircle className="w-5 h-5 text-[#B58A4A]" />
          </div>
          <div>
            <h2 id="help-heading" className="text-lg font-serif font-bold text-[#244A3A]">
              {lang === 'mr' ? 'काही अडचण येत आहे का?' : 'Need help?'}
            </h2>
            <p className="text-sm text-[#55635B]">{lang === 'mr' ? 'काम करताना उपयुक्त सूचना:' : 'Helpful reminders:'}</p>
          </div>
        </div>
        <ul className="space-y-2.5 text-base text-[#244A3A] font-medium pl-2">
          <li className="flex items-start gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[#244A3A] mt-2 shrink-0" />
            <span>{lang === 'mr' ? 'फोटो ५ MB पेक्षा लहान ठेवा.' : 'Keep photos under 5 MB.'}</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[#244A3A] mt-2 shrink-0" />
            <span>{lang === 'mr' ? "माहिती वेबसाइटवरून लपवायची असेल तर 'प्रकाशित' बंद करा. हटवल्यास ती परत मिळणार नाही." : "To hide an item from the website, turn off 'Published'. A deleted item cannot be brought back."}</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[#244A3A] mt-2 shrink-0" />
            <span>{lang === 'mr' ? 'मोठा व्हिडिओ असल्यास YouTube दुवा वापरा; लहान व्हिडिओ थेट अपलोड करता येतो.' : 'For long videos use a YouTube link; short videos can be uploaded directly.'}</span>
          </li>
        </ul>
      </section>
    </div>
  );
};
