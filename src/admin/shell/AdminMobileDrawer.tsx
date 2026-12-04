import React, { useEffect } from 'react';
import { AdminTab } from '../shared/types';
import { AdminNavItemDef } from './navItems';
import { PageRoute } from '../../types';
import { X, ArrowLeft, LogOut } from 'lucide-react';
import { SansthaLogo } from '../../components/SansthaLogo';

export interface AdminMobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'mr' | 'en';
  activeTab: AdminTab;
  navItems: AdminNavItemDef[];
  handleNavClick: (item: AdminNavItemDef) => void;
  setCurrentRoute: (route: PageRoute) => void;
  handleLogout: () => void;
  adminName?: string;
}

export const AdminMobileDrawer: React.FC<AdminMobileDrawerProps> = ({
  isOpen,
  onClose,
  lang,
  activeTab,
  navItems,
  handleNavClick,
  setCurrentRoute,
  handleLogout,
  adminName,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden flex bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'mr' ? 'प्रशासकीय मेनू' : 'Admin Menu'}
    >
      <div
        className="w-full max-w-[320px] bg-white h-full shadow-2xl flex flex-col justify-between p-4 overflow-y-auto animate-in slide-in-from-left duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2DACB]">
            <div className="flex items-center gap-2.5">
              <SansthaLogo variant="symbol" />
              <div>
                <h2 className="font-serif font-bold text-base leading-[1.4] text-[#244A3A]">
                  {lang === 'mr' ? 'प्रशासकीय मेनू' : 'Admin Menu'}
                </h2>
                {adminName && (
                  <p className="text-xs text-[#55635B] truncate max-w-[180px]">{adminName}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'mr' ? 'मेनू बंद करा' : 'Close Menu'}
              className="p-2 rounded-xl text-[#244A3A] hover:bg-[#FAF8F3] border border-[#D8CEBE] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav
            aria-label={lang === 'mr' ? 'प्रशासकीय पर्याय' : 'Admin Navigation'}
            className="space-y-1.5"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                activeTab === item.defaultTab ||
                Boolean(item.subTabs?.some((sub) => sub.id === activeTab));

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    handleNavClick(item);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl text-left transition-all min-h-[48px] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#244A3A] ${
                    isActive
                      ? 'bg-[#244A3A] text-white shadow-sm'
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
          </nav>
        </div>

        <div className="pt-4 border-t border-[#E2DACB] space-y-2 mt-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              setCurrentRoute('home');
            }}
            className="w-full flex items-center gap-2.5 px-4 py-3 rounded-xl text-left text-sm font-bold text-[#244A3A] hover:bg-[#FAF8F3] border border-[#D8CEBE] min-h-[44px] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#B58A4A]" />
            <span>{lang === 'mr' ? 'वेबसाइट पाहा' : 'View Website'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              handleLogout();
            }}
            className="w-full flex items-center gap-2.5 px-4 py-3 rounded-xl text-left text-sm font-bold text-[#8F3426] hover:bg-[#FBECE9] border border-[#ECCAC3] min-h-[44px] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-[#8F3426]" />
            <span>{lang === 'mr' ? 'बाहेर पडा' : 'Logout'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
