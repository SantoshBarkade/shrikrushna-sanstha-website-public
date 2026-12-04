import type { LangMode } from '../../utils/i18n';

export type IntroSceneId = 'roots' | 'vision' | 'impact' | 'invitation';

export interface IntroSceneText {
  kicker: string;
  heading: string;
  description?: string;
  ctaLabel?: string;
  alt: string;
}

export interface IntroSceneDefinition {
  id: IntroSceneId;
  stepNumber: string;
  imageSrc: string;
  mobileImageSrc?: string;
  layoutMode: 'fullbleed' | 'mobile-contained-split';
  focalClass: string;
  scrimVariant: 'bottom-left' | 'bottom-focus' | 'forest-split' | 'golden-horizon';
  copy: Record<LangMode, IntroSceneText>;
}

export const INTRO_SCENES: IntroSceneDefinition[] = [
  {
    id: 'roots',
    stepNumber: '01 / 04',
    imageSrc: '/intro-roots.webp',
    mobileImageSrc: '/intro-roots-mobile.webp',
    layoutMode: 'fullbleed',
    focalClass: 'object-[58%_42%] md:object-center',
    scrimVariant: 'bottom-left',
    copy: {
      mr: {
        kicker: '०१ • आमची मुळे',
        heading: 'श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था',
        description: 'नादरपूर, ता. कन्नड, जि. छत्रपती संभाजीनगर, महाराष्ट्र',
        alt: 'सूर्योदयातील महाराष्ट्राचे ग्रामीण निसर्गचित्र, डोंगर, गावातील घरे आणि मंदिर',
      },
      en: {
        kicker: '01 • Our Roots',
        heading: 'Shrikrushna Sanskrutik & Gramin Vikas Sanstha',
        description: 'Nadarpur, Tahsil Kannad, Dist. Chhatrapati Sambhajinagar, Maharashtra',
        alt: 'Sunrise over rural Maharashtra hills, village cottages, and temple',
      },
    },
  },
  {
    id: 'vision',
    stepNumber: '02 / 04',
    imageSrc: '/intro-vision.webp',
    layoutMode: 'fullbleed',
    focalClass: 'object-[38%_26%] md:object-center',
    scrimVariant: 'bottom-focus',
    copy: {
      mr: {
        kicker: '०२ • आमचे ध्येय',
        heading: 'संस्कृती, समाज आणि ग्रामीण विकासाचा समतोल प्रवास',
        description: 'ग्रामीण भागातील शिक्षण, आरोग्य, संस्कृती आणि सामाजिक उन्नतीसाठी कार्यरत एक समर्पित संस्था.',
        alt: 'वटवृक्षाच्या सावलीत एकत्र बसून संवाद साधणारे ग्रामस्थ व समाजसेवक',
      },
      en: {
        kicker: '02 • Our Vision & Purpose',
        heading: 'A Balanced Journey of Culture, Community & Rural Progress',
        description:
          'A dedicated public welfare institution advancing education, public health, cultural values, and collective rural upliftment.',
        alt: 'Community members seated together beneath a sprawling banyan tree in discussion',
      },
    },
  },
  {
    id: 'impact',
    stepNumber: '03 / 04',
    imageSrc: '/intro-impact.webp',
    layoutMode: 'mobile-contained-split',
    focalClass: 'sm:object-cover sm:object-center',
    scrimVariant: 'forest-split',
    copy: {
      mr: {
        kicker: '०३ • आमचे कार्यक्षेत्र',
        heading: 'सर्वांगीण ग्रामीण विकासासाठी उपक्रम',
        description: 'शिक्षण · आरोग्य · सामाजिक विकास · पर्यावरण · संस्कृती',
        alt: 'शिक्षण, आरोग्य सेवा, लोककला व संस्कृती आणि शाश्वत शेती दर्शवणारे कार्यचित्र',
      },
      en: {
        kicker: '03 • Our Areas of Work',
        heading: 'Holistic Initiatives for Rural Development',
        description: 'Education · Healthcare · Social Development · Environment · Culture',
        alt: 'Four-panel scene illustrating education, healthcare, traditional culture, and sustainable farming',
      },
    },
  },
  {
    id: 'invitation',
    stepNumber: '04 / 04',
    imageSrc: '/intro-invitation.webp',
    layoutMode: 'fullbleed',
    focalClass: 'object-[58%_45%] md:object-center',
    scrimVariant: 'golden-horizon',
    copy: {
      mr: {
        kicker: '०४ • चला, एकत्रितपणे',
        heading: 'चला, ग्रामीण विकासाच्या या प्रवासात सहभागी होऊया!',
        description: 'नादरपूर, कन्नड व संपूर्ण परिसरातील समाजकल्याण उपक्रमांची अधिकृत माहिती व सहभाग दालन.',
        ctaLabel: 'संस्थेच्या संकेतस्थळावर प्रवेश करा',
        alt: 'महाराष्ट्रातील ग्रामीण परिसरावर सुवर्ण सूर्यास्त आणि हिरवे शिवार',
      },
      en: {
        kicker: '04 • Together Forward',
        heading: 'Come, Join This Journey of Grassroots Rural Progress!',
        description:
          'Explore official initiatives, welfare schemes, reports, and community programs of Shrikrushna Sanstha.',
        ctaLabel: 'Enter Sanstha Website',
        alt: 'Golden sunset casting warm light over hills, village cottages, and green fields',
      },
    },
  },
];

export interface IntroUiControlsText {
  regionLabel: string;
  skipLabel: string;
  skipAria: string;
  prevLabel: string;
  nextLabel: string;
  progressLabel: string;
  goToScenePrefix: string;
}

export const INTRO_CONTROLS: Record<LangMode, IntroUiControlsText> = {
  mr: {
    regionLabel: 'संस्था परिचय सादरीकरण',
    skipLabel: 'परिचय वगळा',
    skipAria: 'परिचय वगळून मुख्य संकेतस्थळावर जा',
    prevLabel: 'मागील',
    nextLabel: 'पुढे जा',
    progressLabel: 'प्रसंग प्रगती',
    goToScenePrefix: 'प्रसंग पहा',
  },
  en: {
    regionLabel: 'Shrikrushna Sanstha Introduction',
    skipLabel: 'Skip Intro',
    skipAria: 'Skip introduction and open main website',
    prevLabel: 'Previous',
    nextLabel: 'Continue',
    progressLabel: 'Scene progress',
    goToScenePrefix: 'Go to scene',
  },
};
