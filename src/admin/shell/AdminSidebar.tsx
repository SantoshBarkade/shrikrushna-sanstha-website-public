import React from 'react';
import { AdminTab } from '../shared/types';
import { AdminNavItemDef } from './navItems';
import { PageRoute } from '../../types';
import { ArrowLeft, LogOut } from 'lucide-react';

export interface AdminSidebarProps {
  lang: 'mr' | 'en';
  activeTab: AdminTab;
  navItems: AdminNavItemDef[];
  handleNavClick: (item: AdminNavItemDef) => void;
  setCurrentRoute: (route: PageRoute) => void;
  handleLogout: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  lang,
  activeTab,
  navItems,
  handleNavClick,
  setCurrentRoute,
  handleLogout,
}) => {
  return (
    <aside className="hidden lg:block lg:col-span-3">
      <nav
        aria-label={lang === 'mr' ? 'प्रशासकीय नेव्हिगेशन' : 'Admin Navigation'}
        className="bg-white rounded-2xl border border-[#E2DACB] p-3 space-y-3 sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto no-scrollbar flex flex-col justify-between"
      >
        <div className="space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#7A6B58] px-3 pt-1 pb-1 border-b border-[#F0ECE2] mb-1">
            {lang === 'mr' ? 'प्रशासकीय विभाग' : 'Admin Menu'}
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeTab === item.defaultTab ||
              Boolean(item.subTabs?.some((sub) => sub.id === activeTab));

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all min-h-[48px] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#244A3A] focus:ring-offset-2 ${
                  isActive
                    ? 'bg-[#244A3A] text-white shadow-xs'
                    : 'text-[#244A3A] hover:bg-[#FAF8F3] border border-transparent hover:border-[#D8CEBE]'
                }`}
                aria-label={`${item.labelMr} - ${item.labelEn}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      isActive ? 'text-[#B58A4A]' : 'text-[#244A3A]'
                    }`}
                  />
                  <div className="min-w-0">
                    <div
                      className={`text-base font-bold leading-[1.4] pt-[1px] break-words ${
                        isActive ? 'text-white' : 'text-[#244A3A]'
                      }`}
                    >
                      {item.labelMr}
                    </div>
                    <div
                      className={`text-xs leading-[1.35] break-words ${
                        isActive ? 'text-[#D8E6DE]' : 'text-[#7A6B58]'
                      }`}
                    >
                      {item.labelEn}
                    </div>
                  </div>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500 text-white shrink-0">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="pt-3 border-t border-[#E2DACB] space-y-2 mt-2">
          <button
            type="button"
            onClick={() => setCurrentRoute('home')}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold text-[#244A3A] hover:bg-[#FAF8F3] border border-[#D8CEBE] min-h-[44px] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#B58A4A]" />
            <span>{lang === 'mr' ? 'वेबसाइट पाहा' : 'View Website'}</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold text-[#8F3426] hover:bg-[#FBECE9] border border-[#ECCAC3] min-h-[44px] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-[#8F3426]" />
            <span>{lang === 'mr' ? 'बाहेर पडा' : 'Logout'}</span>
          </button>
        </div>
      </nav>
    </aside>
  );
};
