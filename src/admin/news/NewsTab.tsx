import React, { useState, useRef } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { AnnouncementItem, CategoryKey } from '../../types';
import { NewsForm } from './NewsForm';
import { NewsList } from './NewsList';
import { useConfirm } from '../shared/useConfirm';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';

export interface NewsTabProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
}

export const NewsTab: React.FC<NewsTabProps> = ({ lang, showToast }) => {
  const { confirmDiscard } = useConfirm();
  const { state, addAnnouncement, updateAnnouncement, deleteAnnouncement } = useSanstha();

  // --- NEWS & ANNOUNCEMENTS FORM STATE ---
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const initialNewsRef = useRef<{
    newsTitle: string;
    newsTitleEn: string;
    newsDate: string;
    newsDateEn: string;
    newsCategory: CategoryKey;
    newsUpcoming: boolean;
    newsSummary: string;
    newsSummaryEn: string;
    newsContent: string;
    newsContentEn: string;
    newsCoverUrl: string;
    newsPublished: boolean;
  } | null>(null);

  const [newsTitle, setNewsTitle] = useState('');
  const [newsTitleEn, setNewsTitleEn] = useState('');
  const [newsDate, setNewsDate] = useState('२०२५-०४-१५');
  const [newsDateEn, setNewsDateEn] = useState('2025-04-15');
  const [newsCategory, setNewsCategory] = useState<CategoryKey>('शिक्षण');
  const [newsUpcoming, setNewsUpcoming] = useState(true);
  const [newsSummary, setNewsSummary] = useState('');
  const [newsSummaryEn, setNewsSummaryEn] = useState('');
  const [newsContent, setNewsContent] = useState('');
  const [newsContentEn, setNewsContentEn] = useState('');
  const [newsCoverUrl, setNewsCoverUrl] = useState('');
  const [newsExtraImages, setNewsExtraImages] = useState<string[]>([]);
  const [newsExtraUrlInput, setNewsExtraUrlInput] = useState('');
  const [newsPublished, setNewsPublished] = useState(true);
  const [isSavingNews, setIsSavingNews] = useState(false);
  const [isDeletingNewsId, setIsDeletingNewsId] = useState<string | null>(null);
  const [isTogglingPublishNewsId, setIsTogglingPublishNewsId] = useState<string | null>(null);
  // ADM-20: Announcements Active / Expired Filter State
  const [announcementFilter, setAnnouncementFilter] = useState<'all' | 'active' | 'expired'>('all');

  const resetNewsForm = () => {
    setEditingNewsId(null);
    initialNewsRef.current = null;
    setNewsTitle('');
    setNewsTitleEn('');
    setNewsDate('२०२५-०४-१५');
    setNewsDateEn('2025-04-15');
    setNewsCategory('शिक्षण');
    setNewsUpcoming(true);
    setNewsSummary('');
    setNewsSummaryEn('');
    setNewsContent('');
    setNewsContentEn('');
    setNewsCoverUrl('');
    setNewsExtraImages([]);
    setNewsPublished(true);
  };

  const startEditNews = async (item: AnnouncementItem) => {
    if (editingNewsId && editingNewsId !== item.id && isNewsDirty()) {
      const ok = await confirmDiscard(lang);
      if (!ok) return;
    }
    initialNewsRef.current = {
      newsTitle: item.title,
      newsTitleEn: item.titleEn || '',
      newsDate: item.date,
      newsDateEn: item.dateEn || item.date,
      newsCategory: item.category,
      newsUpcoming: Boolean(item.isUpcoming),
      newsSummary: item.summary,
      newsSummaryEn: item.summaryEn || '',
      newsContent: item.content || '',
      newsContentEn: item.contentEn || '',
      newsCoverUrl: item.coverImageUrl || '',
      newsPublished: item.published !== false,
    };
    setEditingNewsId(item.id);
    setNewsTitle(item.title);
    setNewsTitleEn(item.titleEn || '');
    setNewsDate(item.date);
    setNewsDateEn(item.dateEn || item.date);
    setNewsCategory(item.category);
    setNewsUpcoming(item.isUpcoming);
    setNewsSummary(item.summary);
    setNewsSummaryEn(item.summaryEn || '');
    setNewsContent(item.content || '');
    setNewsContentEn(item.contentEn || '');
    setNewsCoverUrl(item.coverImageUrl || '');
    setNewsExtraImages(item.images || []);
    setNewsPublished(item.published !== false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isNewsDirty = (): boolean => {
    if (!editingNewsId || !initialNewsRef.current) return false;
    const b = initialNewsRef.current;
    return (
      newsTitle !== b.newsTitle ||
      newsTitleEn !== b.newsTitleEn ||
      newsDate !== b.newsDate ||
      newsDateEn !== b.newsDateEn ||
      newsCategory !== b.newsCategory ||
      newsUpcoming !== b.newsUpcoming ||
      newsSummary !== b.newsSummary ||
      newsSummaryEn !== b.newsSummaryEn ||
      newsContent !== b.newsContent ||
      newsContentEn !== b.newsContentEn ||
      newsCoverUrl !== b.newsCoverUrl ||
      newsPublished !== b.newsPublished
    );
  };

  const handleCancelEditNews = async () => {
    if (isNewsDirty()) {
      const ok = await confirmDiscard(lang);
      if (!ok) return;
    }
    resetNewsForm();
  };

  const handleSaveNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingNews) return;

    if (!newsTitle.trim()) {
      showToast(lang === 'mr' ? 'कृपया कार्यक्रम / बातमीचे शीर्षक प्रविष्ट करा.' : 'Please enter event / notice title.');
      return;
    }
    if (!newsSummary.trim()) {
      showToast(lang === 'mr' ? 'कृपया संक्षिप्त माहिती प्रविष्ट करा.' : 'Please enter summary.');
      return;
    }

    const existing = editingNewsId ? state.announcements.find((a) => a.id === editingNewsId) : null;

    const payload = {
      title: newsTitle.trim(),
      titleEn: newsTitleEn.trim(),
      date: newsDate.trim() || (existing?.date ?? new Date().toISOString().split('T')[0]),
      dateEn: newsDateEn.trim() || undefined,
      isUpcoming: newsUpcoming,
      category: newsCategory,
      summary: newsSummary.trim(),
      summaryEn: newsSummaryEn.trim(),
      content: newsContent.trim() || (existing?.content ?? newsSummary.trim()),
      contentEn: newsContentEn.trim(),
      coverImageUrl: newsCoverUrl.trim() || newsExtraImages[0] || existing?.coverImageUrl || undefined,
      images: newsExtraImages,
      published: newsPublished,
    };

    setIsSavingNews(true);
    try {
      if (editingNewsId) {
        const res = await updateAnnouncement(editingNewsId, payload);
        if (res.success) {
          showToast(lang === 'mr' ? 'कार्यक्रम / बातमी यशस्वीरित्या अद्ययावत केली!' : 'Event / notice updated successfully!');
          resetNewsForm();
        } else {
          showToast(res.error || (lang === 'mr' ? 'अद्ययावत करण्यात त्रुटी आली.' : 'Failed to update announcement.'));
        }
      } else {
        const res = await addAnnouncement(payload);
        if (res.success) {
          showToast(lang === 'mr' ? 'नवीन कार्यक्रम / बातमी यशस्वीरित्या जतन केली!' : 'Event / notice created successfully!');
          resetNewsForm();
        } else {
          showToast(res.error || (lang === 'mr' ? 'जतन करण्यात त्रुटी आली.' : 'Failed to save announcement.'));
        }
      }
    } catch (err: any) {
      showToast(err?.message || (lang === 'mr' ? 'सर्व्हर त्रुटी आली.' : 'Server error occurred.'));
    } finally {
      setIsSavingNews(false);
    }
  };

  useRegisterWorkspaceDirty('news', 'form', () =>
    editingNewsId
      ? isNewsDirty()
      : Boolean(newsTitle.trim() || newsSummary.trim() || newsContent.trim() || newsCoverUrl.trim())
  );

  return (
    <div className="space-y-6">
      <NewsForm
        lang={lang}
        editingNewsId={editingNewsId}
        newsTitle={newsTitle}
        setNewsTitle={setNewsTitle}
        newsTitleEn={newsTitleEn}
        setNewsTitleEn={setNewsTitleEn}
        newsDate={newsDate}
        setNewsDate={setNewsDate}
        newsDateEn={newsDateEn}
        setNewsDateEn={setNewsDateEn}
        newsCategory={newsCategory}
        setNewsCategory={setNewsCategory}
        newsUpcoming={newsUpcoming}
        setNewsUpcoming={setNewsUpcoming}
        newsCoverUrl={newsCoverUrl}
        setNewsCoverUrl={setNewsCoverUrl}
        newsExtraImages={newsExtraImages}
        setNewsExtraImages={setNewsExtraImages}
        newsExtraUrlInput={newsExtraUrlInput}
        setNewsExtraUrlInput={setNewsExtraUrlInput}
        newsSummary={newsSummary}
        setNewsSummary={setNewsSummary}
        newsSummaryEn={newsSummaryEn}
        setNewsSummaryEn={setNewsSummaryEn}
        newsContent={newsContent}
        setNewsContent={setNewsContent}
        newsContentEn={newsContentEn}
        setNewsContentEn={setNewsContentEn}
        newsPublished={newsPublished}
        setNewsPublished={setNewsPublished}
        isSavingNews={isSavingNews}
        handleSaveNews={handleSaveNews}
        handleCancelEditNews={handleCancelEditNews}
      />

      <NewsList
        lang={lang}
        announcements={state.announcements}
        announcementFilter={announcementFilter}
        setAnnouncementFilter={setAnnouncementFilter}
        startEditNews={startEditNews}
        updateAnnouncement={updateAnnouncement}
        deleteAnnouncement={deleteAnnouncement}
        showToast={showToast}
        isTogglingPublishNewsId={isTogglingPublishNewsId}
        setIsTogglingPublishNewsId={setIsTogglingPublishNewsId}
        isDeletingNewsId={isDeletingNewsId}
        setIsDeletingNewsId={setIsDeletingNewsId}
      />
    </div>
  );
};
