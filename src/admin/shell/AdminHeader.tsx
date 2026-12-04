import React from 'react';
import { SansthaLogo } from '../../components/SansthaLogo';
import { AdminProfile } from '../../api';
import { PageRoute } from '../../types';
import { AdminTab } from '../shared/types';
import { AdminNavItemDef } from './navItems';
import { ArrowLeft, LogOut, Menu } from 'lucide-react';

export interface AdminHeaderProps {
  lang: 'mr' | 'en';
  activeTab: AdminTab;
  handleTabSwitch: (tab: AdminTab) => void;
  adminProfile: AdminProfile | null;
  handleLogout: () => void;
  setCurrentRoute: (route: PageRoute) => void;
  navItems: AdminNavItemDef[];
  activeNavItem?: AdminNavItemDef;
  onOpenMobileDrawer: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  lang,
  activeTab,
  handleTabSwitch,
  adminProfile,
  handleLogout,
  setCurrentRoute,
  activeNavItem,
  onOpenMobileDrawer,
}) => {
  const hasSubTabs = Boolean(activeNavItem?.subTabs && activeNavItem.subTabs.length > 1);

  return (
    <header className="bg-[#244A3A] text-white border-b border-[#B58A4A]/40 sticky top-0 z-40 shadow-xs">
      {/* Top Bar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <SansthaLogo variant="symbol" />
          <div className="min-w-0">
            <h1 className="font-serif font-bold text-base sm:text-lg text-white leading-[1.45] pt-[2px] break-words">
              {lang === 'mr' ? 'प्रशासकीय नियंत्रण कक्ष (CMS)' : 'Website Admin CMS'}
            </h1>
            <p className="text-[11px] leading-[1.4] text-[#D8E6DE] hidden md:block">
              {lang === 'mr'
                ? 'सर्व माहिती जोडा, संपादित करा (Update) किंवा हटवा (Delete)'
                : 'Manage and update website content'}
            </p>
          </div>
        </div>

        {/* Desktop Header Actions */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          {adminProfile && (
            <span className="text-xs text-[#D8E6DE] bg-white/10 px-3 py-1.5 rounded-lg font-medium">
              {adminProfile.full_name || adminProfile.username}
            </span>
          )}
          <button
            type="button"
            onClick={() => setCurrentRoute('home')}
            className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer min-h-[38px]"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#B58A4A]" />
            <span>{lang === 'mr' ? 'वेबसाइट पाहा' : 'View Site'}</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="px-3.5 py-1.5 bg-[#8F3426] hover:bg-[#74281C] text-white rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer min-h-[38px]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{lang === 'mr' ? 'बाहेर पडा' : 'Logout'}</span>
          </button>
        </div>

        {/* Mobile Top Bar Menu Button */}
        <div className="flex lg:hidden items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenMobileDrawer}
            aria-label={lang === 'mr' ? 'प्रशासकीय मेनू उघडा' : 'Open Admin Menu'}
            className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-xl cursor-pointer border border-white/20 min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-[#B58A4A]"
          >
            <Menu className="w-5 h-5 text-white" />
          </button>
        </div>
      </div>

      {/* Row of Sub-Tab Pills (only when menu item has >1 sub-tabs) */}
      {hasSubTabs && activeNavItem?.subTabs && (
        <div className="bg-[#1B3A2D] border-t border-white/10 px-3 sm:px-6 py-2 overflow-x-auto no-scrollbar">
          <div className="max-w-7xl mx-auto flex items-center gap-2 whitespace-nowrap min-w-max sm:min-w-0">
            {activeNavItem.subTabs.map((sub) => {
              const isSubActive = activeTab === sub.id;

              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => handleTabSwitch(sub.id)}
                  className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm transition-all min-h-[40px] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#B58A4A] ${
                    isSubActive
                      ? 'bg-[#B58A4A] text-white font-bold shadow-xs'
                      : sub.isMuted
                      ? 'bg-white/5 text-white/60 hover:bg-white/15 hover:text-white/80 border border-white/10 font-normal'
                      : 'bg-white/10 text-white/90 hover:bg-white/20 font-semibold'
                  }`}
                  aria-label={`${sub.labelMr} - ${sub.labelEn}`}
                >
                  <span className="font-bold">{sub.labelMr}</span>
                  <span className={`text-[11px] sm:text-xs opacity-75 ${isSubActive ? 'text-white' : 'text-slate-300'}`}>
                    / {sub.labelEn}
                  </span>
                  {sub.badge !== undefined && sub.badge > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-red-600 text-white leading-tight">
                      {sub.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
};
