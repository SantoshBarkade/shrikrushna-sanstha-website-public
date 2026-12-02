import { useState, useMemo, useEffect } from 'react';
import { EventItem, AnnouncementItem } from '../../types';
import { getEventPhase } from '../../utils/eventPhase';

export type ActiveItemType =
  | { kind: 'event'; data: EventItem }
  | { kind: 'announcement'; data: AnnouncementItem };

export function useNewsFilters(
  events: EventItem[],
  announcements: AnnouncementItem[],
  lang: 'mr' | 'en'
) {
  const [filterType, setFilterType] = useState<'all' | 'events' | 'announcements'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('सर्व');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeModalItem, setActiveModalItem] = useState<ActiveItemType | null>(null);
  const [shareToast, setShareToast] = useState<string | null>(null);

  const publishedEvents: EventItem[] = useMemo(
    () => (events || []).filter((e) => e.published),
    [events]
  );

  const publishedAnnouncements: AnnouncementItem[] = useMemo(
    () => (announcements || []).filter((a) => a.published),
    [announcements]
  );

  const totalPublishedCount = publishedEvents.length + publishedAnnouncements.length;

  // Upcoming items count
  const upcomingCount = useMemo(() => {
    const evUpcoming = publishedEvents.filter((e) => {
      const phase = getEventPhase(e);
      return phase === 'upcoming' || phase === 'ongoing';
    }).length;
    const annUpcoming = publishedAnnouncements.filter((a) => a.isUpcoming).length;
    return evUpcoming + annUpcoming;
  }, [publishedEvents, publishedAnnouncements]);

  // Completed items count
  const completedCount = useMemo(() => {
    const evComp = publishedEvents.filter((e) => getEventPhase(e) === 'completed').length;
    const annComp = publishedAnnouncements.filter((a) => !a.isUpcoming).length;
    return evComp + annComp;
  }, [publishedEvents, publishedAnnouncements]);

  // Extract dynamic categories from real published data
  const availableCategories = useMemo(() => {
    const cats = new Set<string>();
    cats.add('सर्व');
    publishedEvents.forEach((e) => {
      if (e.category) cats.add(e.category);
    });
    publishedAnnouncements.forEach((a) => {
      if (a.category) cats.add(a.category);
    });
    return Array.from(cats);
  }, [publishedEvents, publishedAnnouncements]);

  // Close modal with Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveModalItem(null);
      }
    };
    if (activeModalItem) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeModalItem]);

  // Auto-dismiss share toast
  useEffect(() => {
    if (!shareToast) return;
    const timer = setTimeout(() => setShareToast(null), 3500);
    return () => clearTimeout(timer);
  }, [shareToast]);

  const handleShare = (_itemKind: 'event' | 'announcement', title: string) => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: title,
        text: `${title} - श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था`,
        url: shareUrl,
      }).catch(() => {});
    } else {
      try {
        navigator.clipboard.writeText(shareUrl);
        setShareToast(
          lang === 'mr'
            ? 'नोंदीची लिंक क्लिपबोर्डवर सेव्ह झाली आहे!'
            : 'Link copied to clipboard!'
        );
      } catch {
        setShareToast(
          lang === 'mr'
            ? 'नोंद शेअर करण्यासाठी पत्ता बारमधील URL वापरा.'
            : 'Please copy the URL from browser address bar.'
        );
      }
    }
  };

  // Filtered Events
  const filteredEvents = useMemo(() => {
    if (filterType === 'announcements') return [];
    return publishedEvents.filter((evt) => {
      if (selectedCategory !== 'सर्व' && evt.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const titleMatch =
          evt.title?.toLowerCase().includes(q) || evt.titleEn?.toLowerCase().includes(q);
        const summaryMatch =
          evt.summary?.toLowerCase().includes(q) || evt.summaryEn?.toLowerCase().includes(q);
        const descMatch =
          evt.description?.toLowerCase().includes(q) || evt.descriptionEn?.toLowerCase().includes(q);
        const venueMatch =
          evt.venue?.toLowerCase().includes(q) || evt.venueEn?.toLowerCase().includes(q);
        const dateMatch =
          evt.startDate?.toLowerCase().includes(q) ||
          evt.eventDateTextMr?.toLowerCase().includes(q) ||
          evt.eventDateTextEn?.toLowerCase().includes(q);
        if (!titleMatch && !summaryMatch && !descMatch && !venueMatch && !dateMatch) {
          return false;
        }
      }
      return true;
    });
  }, [publishedEvents, filterType, selectedCategory, searchQuery]);

  // Filtered Announcements
  const filteredAnnouncements = useMemo(() => {
    if (filterType === 'events') return [];
    return publishedAnnouncements.filter((ann) => {
      if (selectedCategory !== 'सर्व' && ann.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const titleMatch =
          ann.title?.toLowerCase().includes(q) || ann.titleEn?.toLowerCase().includes(q);
        const summaryMatch =
          ann.summary?.toLowerCase().includes(q) || ann.summaryEn?.toLowerCase().includes(q);
        const contentMatch =
          ann.content?.toLowerCase().includes(q) || ann.contentEn?.toLowerCase().includes(q);
        const dateMatch =
          ann.date?.toLowerCase().includes(q) || ann.dateEn?.toLowerCase().includes(q);
        if (!titleMatch && !summaryMatch && !contentMatch && !dateMatch) {
          return false;
        }
      }
      return true;
    });
  }, [publishedAnnouncements, filterType, selectedCategory, searchQuery]);

  const totalFilteredCount = filteredEvents.length + filteredAnnouncements.length;

  const resetFilters = () => {
    setFilterType('all');
    setSelectedCategory('सर्व');
    setSearchQuery('');
  };

  return {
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
  };
}
