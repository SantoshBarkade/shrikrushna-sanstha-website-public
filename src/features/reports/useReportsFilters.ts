import { useState, useMemo, useEffect } from 'react';
import { ReportItem } from '../../types';
import { isReportPdfAvailable, getReportUnavailableNotice } from '../../utils/validation';
import { resolveMediaUrl } from '../../utils/mediaUrl';

export function useReportsFilters(publishedReports: ReportItem[], lang: 'mr' | 'en') {
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('सर्व');
  const [selectedReport, setSelectedReport] = useState<ReportItem | null>(null);

  // Derive dynamic list of categories from real data
  const availableCategories = useMemo(() => {
    const cats = new Set<string>();
    publishedReports.forEach((r) => {
      const cat = lang === 'mr' ? r.category : r.categoryEn || r.category;
      if (cat) cats.add(cat);
    });
    return ['सर्व', ...Array.from(cats)];
  }, [publishedReports, lang]);

  // Filtered reports based on category and search query
  const filteredReports = useMemo(() => {
    return publishedReports.filter((report) => {
      const title = lang === 'mr' ? report.title : report.titleEn || report.title;
      const period = lang === 'mr' ? report.period : report.periodEn || report.period;
      const summary = lang === 'mr' ? report.summary : report.summaryEn || report.summary;
      const category = lang === 'mr' ? report.category : report.categoryEn || report.category;

      const matchesCategory =
        selectedCategory === 'सर्व' ||
        category.toLowerCase() === selectedCategory.toLowerCase();

      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        title.toLowerCase().includes(query) ||
        summary.toLowerCase().includes(query) ||
        period.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [publishedReports, selectedCategory, searchQuery, lang]);

  const handleDownload = (reportTitle: string, url?: string) => {
    if (isReportPdfAvailable(url)) {
      window.open(resolveMediaUrl(url), '_blank', 'noopener,noreferrer');
      return;
    }
    setDownloadNotice(getReportUnavailableNotice(reportTitle, lang));
    setTimeout(() => setDownloadNotice(null), 6000);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('सर्व');
  };

  // Keyboard navigation: Escape key closes details modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedReport && e.key === 'Escape') {
        setSelectedReport(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedReport]);

  return {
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
  };
}
