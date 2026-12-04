import React from 'react';
import { AdminTab } from '../shared/types';
import {
  LayoutDashboard,
  Calendar,
  Image as ImageIcon,
  Layers,
  Landmark,
  FolderOpen,
  Users,
  FileText,
  HeartHandshake,
  Settings,
} from 'lucide-react';

export interface AdminSubTabDef {
  id: AdminTab;
  labelMr: string;
  labelEn: string;
  badge?: number;
  isMuted?: boolean;
}

export interface AdminNavItemDef {
  id: string;
  labelMr: string;
  labelEn: string;
  icon: React.FC<{ className?: string }>;
  defaultTab: AdminTab;
  subTabs?: AdminSubTabDef[];
  badge?: number;
}

export function getAdminNavItems(inquiryUnread: number, volunteerNew: number): AdminNavItemDef[] {
  const combinedBadge = (inquiryUnread > 0 ? inquiryUnread : 0) + (volunteerNew > 0 ? volunteerNew : 0);

  return [
    {
      id: 'dashboard',
      labelMr: 'डॅशबोर्ड',
      labelEn: 'Dashboard',
      icon: LayoutDashboard,
      defaultTab: 'dashboard',
    },
    {
      id: 'news_events',
      labelMr: 'बातम्या व कार्यक्रम',
      labelEn: 'News & Events',
      icon: Calendar,
      defaultTab: 'news',
      subTabs: [
        { id: 'news', labelMr: 'बातम्या', labelEn: 'News' },
        { id: 'events', labelMr: 'कार्यक्रम', labelEn: 'Events' },
      ],
    },
    {
      id: 'media_gallery',
      labelMr: 'छायाचित्रे व व्हिडिओ',
      labelEn: 'Photos & Videos',
      icon: ImageIcon,
      defaultTab: 'gallery',
      subTabs: [
        { id: 'gallery', labelMr: 'छायाचित्रे', labelEn: 'Photos' },
        { id: 'videos', labelMr: 'व्हिडिओ', labelEn: 'Videos' },
      ],
    },
    {
      id: 'media_library',
      labelMr: 'मीडिया ग्रंथालय',
      labelEn: 'Media Library',
      icon: FolderOpen,
      defaultTab: 'media',
    },
    {
      id: 'initiatives',
      labelMr: 'उपक्रम',
      labelEn: 'Initiatives',
      icon: Layers,
      defaultTab: 'initiatives',
    },
    {
      id: 'schemes',
      labelMr: 'शासकीय योजना',
      labelEn: 'Government Schemes',
      icon: Landmark,
      defaultTab: 'schemes',
    },
    {
      id: 'officials',
      labelMr: 'पदाधिकारी',
      labelEn: 'Officials',
      icon: Users,
      defaultTab: 'officials',
    },
    {
      id: 'reports',
      labelMr: 'अहवाल',
      labelEn: 'Reports',
      icon: FileText,
      defaultTab: 'reports',
    },
    {
      id: 'messages_volunteers',
      labelMr: 'संदेश व स्वयंसेवक',
      labelEn: 'Messages & Volunteers',
      icon: HeartHandshake,
      defaultTab: 'inbox',
      badge: combinedBadge > 0 ? combinedBadge : undefined,
      subTabs: [
        {
          id: 'inbox',
          labelMr: 'संदेश',
          labelEn: 'Messages',
          badge: inquiryUnread > 0 ? inquiryUnread : undefined,
        },
        {
          id: 'volunteers',
          labelMr: 'स्वयंसेवक',
          labelEn: 'Volunteers',
          badge: volunteerNew > 0 ? volunteerNew : undefined,
        },
      ],
    },
    {
      id: 'org_website',
      labelMr: 'संस्था व वेबसाइट',
      labelEn: 'Organisation & Website',
      icon: Settings,
      defaultTab: 'settings',
      subTabs: [
        { id: 'settings', labelMr: 'संपर्क व संस्था माहिती', labelEn: 'Contact & Organisation' },
        { id: 'homepage', labelMr: 'मुखपृष्ठ', labelEn: 'Home Page' },
        { id: 'pages', labelMr: 'इतर पृष्ठे', labelEn: 'Other Pages' },
      ],
    },
  ];
}

export function findNavItemByTab(
  tab: AdminTab,
  navItems: AdminNavItemDef[] = getAdminNavItems(0, 0)
): AdminNavItemDef | undefined {
  return navItems.find((item) => {
    if (item.defaultTab === tab) return true;
    return item.subTabs?.some((sub) => sub.id === tab);
  });
}
