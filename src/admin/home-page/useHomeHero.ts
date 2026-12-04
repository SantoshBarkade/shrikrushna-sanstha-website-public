import { useState, useEffect, useMemo, useRef } from 'react';
import { useSanstha } from '../../context/SansthaContext';
import { useRegisterWorkspaceDirty } from '../shared/useWorkspaceDirty';
import { validateRequiredText } from '../../utils/adminValidation';

export interface UseHomeHeroProps {
  lang: 'mr' | 'en';
  showToast: (msg: string) => void;
}

export function useHomeHero({ lang, showToast }: UseHomeHeroProps) {
  const { state, siteSettings, updateSiteSetting, addPageSection, updatePageSection } = useSanstha();

  const heroSectionItem = useMemo(
    () => (state.pageSections || []).find((s) => s.pageSlug === 'home' && s.sectionKey === 'hero'),
    [state.pageSections]
  );

  const [heroBadgeMr, setHeroBadgeMr] = useState('');
  const [heroBadgeEn, setHeroBadgeEn] = useState('');
  const [heroTitleMr, setHeroTitleMr] = useState('');
  const [heroTitleEn, setHeroTitleEn] = useState('');
  const [heroSubtitleMr, setHeroSubtitleMr] = useState('');
  const [heroSubtitleEn, setHeroSubtitleEn] = useState('');
  const [heroTaglineMr, setHeroTaglineMr] = useState('');
  const [heroTaglineEn, setHeroTaglineEn] = useState('');
  const [isHeroPublished, setIsHeroPublished] = useState(true);
  const [isSavingHero, setIsSavingHero] = useState(false);
  const [heroTitleError, setHeroTitleError] = useState<string | null>(null);
  const baselineRef = useRef<{
    heroBadgeMr: string;
    heroBadgeEn: string;
    heroTitleMr: string;
    heroTitleEn: string;
    heroSubtitleMr: string;
    heroSubtitleEn: string;
    heroTaglineMr: string;
    heroTaglineEn: string;
    isHeroPublished: boolean;
  } | null>(null);

  useEffect(() => {
    const badgeMr = siteSettings?.hero_badge?.mr || '';
    const badgeEn = siteSettings?.hero_badge?.en || '';
    setHeroBadgeMr(badgeMr);
    setHeroBadgeEn(badgeEn);

    if (heroSectionItem) {
      const next = {
        heroBadgeMr: badgeMr,
        heroBadgeEn: badgeEn,
        heroTitleMr: heroSectionItem.titleMr || '',
        heroTitleEn: heroSectionItem.titleEn || '',
        heroSubtitleMr: heroSectionItem.subtitleMr || '',
        heroSubtitleEn: heroSectionItem.subtitleEn || '',
        heroTaglineMr: heroSectionItem.contentMr || '',
        heroTaglineEn: heroSectionItem.contentEn || '',
        isHeroPublished: heroSectionItem.isPublished,
      };
      setHeroTitleMr(next.heroTitleMr);
      setHeroTitleEn(next.heroTitleEn);
      setHeroSubtitleMr(next.heroSubtitleMr);
      setHeroSubtitleEn(next.heroSubtitleEn);
      setHeroTaglineMr(next.heroTaglineMr);
      setHeroTaglineEn(next.heroTaglineEn);
      setIsHeroPublished(next.isHeroPublished);
      baselineRef.current = next;
    } else {
      const next = {
        heroBadgeMr: badgeMr,
        heroBadgeEn: badgeEn,
        heroTitleMr: 'संस्कृती, शिक्षण, आरोग्य',
        heroTitleEn: 'Culture, Education, Healthcare',
        heroSubtitleMr: 'आणि शाश्वत ग्रामीण विकास',
        heroSubtitleEn: '& Sustainable Rural Progress',
        heroTaglineMr: 'ग्रामीण भागातील शिक्षण, सांस्कृतिक संवर्धन, आरोग्य, पर्यावरण आणि सामाजिक विकासासाठी समर्पित संस्था.',
        heroTaglineEn: 'An institution wholeheartedly committed to quality schooling, cultural heritage preservation, public health, environment, and rural community upliftment.',
        isHeroPublished: true,
      };
      setHeroTitleMr(next.heroTitleMr);
      setHeroTitleEn(next.heroTitleEn);
      setHeroSubtitleMr(next.heroSubtitleMr);
      setHeroSubtitleEn(next.heroSubtitleEn);
      setHeroTaglineMr(next.heroTaglineMr);
      setHeroTaglineEn(next.heroTaglineEn);
      setIsHeroPublished(next.isHeroPublished);
      baselineRef.current = next;
    }
  }, [heroSectionItem, siteSettings]);

  useRegisterWorkspaceDirty('homepage', 'hero', () => {
    const b = baselineRef.current;
    if (!b) return false;
    return (
      heroBadgeMr !== b.heroBadgeMr ||
      heroBadgeEn !== b.heroBadgeEn ||
      heroTitleMr !== b.heroTitleMr ||
      heroTitleEn !== b.heroTitleEn ||
      heroSubtitleMr !== b.heroSubtitleMr ||
      heroSubtitleEn !== b.heroSubtitleEn ||
      heroTaglineMr !== b.heroTaglineMr ||
      heroTaglineEn !== b.heroTaglineEn ||
      isHeroPublished !== b.isHeroPublished
    );
  });

  const handleSaveHeroSection = async (e: React.FormEvent) => {
    e.preventDefault();
    const titleErr = validateRequiredText(
      heroTitleMr,
      lang,
      'मुख्य शीर्षक ओळ १ (मराठी)',
      'Hero Title Line 1 (Marathi)',
      255
    );
    if (titleErr) {
      setHeroTitleError(titleErr);
      showToast(titleErr);
      return;
    }
    setHeroTitleError(null);
    setIsSavingHero(true);
    try {
      const badgeRes = await updateSiteSetting('hero_badge', {
        valueMr: heroBadgeMr.trim(),
        valueEn: heroBadgeEn.trim(),
        description: 'Homepage top hero badge text',
      });
      if (!badgeRes.success) {
        showToast(
          badgeRes.error ||
            (lang === 'mr' ? 'हिरो बॅज जतन करताना त्रुटी आली.' : 'Failed to save hero badge.')
        );
        return;
      }

      const sectionRes = heroSectionItem
        ? await updatePageSection(heroSectionItem.id, {
            titleMr: heroTitleMr.trim(),
            titleEn: heroTitleEn.trim(),
            subtitleMr: heroSubtitleMr.trim(),
            subtitleEn: heroSubtitleEn.trim(),
            contentMr: heroTaglineMr.trim(),
            contentEn: heroTaglineEn.trim(),
            isPublished: isHeroPublished,
          })
        : await addPageSection({
            pageSlug: 'home',
            sectionKey: 'hero',
            titleMr: heroTitleMr.trim(),
            titleEn: heroTitleEn.trim(),
            subtitleMr: heroSubtitleMr.trim(),
            subtitleEn: heroSubtitleEn.trim(),
            contentMr: heroTaglineMr.trim(),
            contentEn: heroTaglineEn.trim(),
            displayOrder: 0,
            isPublished: isHeroPublished,
          });

      if (!sectionRes.success) {
        showToast(
          sectionRes.error ||
            (lang === 'mr' ? 'हिरो विभाग जतन करताना त्रुटी आली.' : 'Failed to save hero section.')
        );
        return;
      }

      showToast(
        lang === 'mr'
          ? 'हिरो विभाग माहिती यशस्वीरित्या जतन केली!'
          : 'Hero section updated successfully!'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      showToast(msg || (lang === 'mr' ? 'हिरो विभाग जतन करताना त्रुटी आली.' : 'Failed to save hero section.'));
    } finally {
      setIsSavingHero(false);
    }
  };

  return {
    heroSectionItem,
    heroBadgeMr,
    setHeroBadgeMr,
    heroBadgeEn,
    setHeroBadgeEn,
    heroTitleMr,
    setHeroTitleMr: (v: string) => {
      setHeroTitleMr(v);
      if (heroTitleError) setHeroTitleError(null);
    },
    heroTitleError,
    heroTitleEn,
    setHeroTitleEn,
    heroSubtitleMr,
    setHeroSubtitleMr,
    heroSubtitleEn,
    setHeroSubtitleEn,
    heroTaglineMr,
    setHeroTaglineMr,
    heroTaglineEn,
    setHeroTaglineEn,
    isHeroPublished,
    setIsHeroPublished,
    isSavingHero,
    handleSaveHeroSection,
  };
}
