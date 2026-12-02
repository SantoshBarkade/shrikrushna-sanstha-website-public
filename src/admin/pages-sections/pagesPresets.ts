export interface PageDefinition {
  slug: string;
  labelMr: string;
  labelEn: string;
}

export const pagesList: PageDefinition[] = [
  { slug: 'about', labelMr: 'संस्थेविषयी पृष्ठ (About Us)', labelEn: 'About Us Page' },
  { slug: 'privacy', labelMr: 'गोपनीयता धोरण (Privacy Policy)', labelEn: 'Privacy Policy Page' },
  { slug: 'work', labelMr: 'कार्यस्तंभ (Work Pillars)', labelEn: 'Work Pillars' },
];

export interface BuiltinHomePreset {
  key: string;
  nameMr: string;
  nameEn: string;
  defaultTitleMr: string;
  defaultTitleEn: string;
  defaultSubtitleMr: string;
  defaultSubtitleEn: string;
  defaultContentMr: string;
  defaultContentEn: string;
  displayOrder: number;
}

export const BUILTIN_HOME_PRESETS: BuiltinHomePreset[] = [
  {
    key: 'identity',
    nameMr: 'संस्थेची ओळख (Our Identity)',
    nameEn: 'Our Identity',
    defaultTitleMr: 'ग्रामीण विकासासाठी समर्पित संस्था',
    defaultTitleEn: 'An Institution Dedicated to Rural Transformation',
    defaultSubtitleMr: 'आमची ओळख',
    defaultSubtitleEn: 'Our Identity',
    defaultContentMr:
      'नादरपूर व परिसरातील ग्रामीण भागात शिक्षण, कला-संस्कृती, आरोग्य, पर्यावरण आणि सामाजिक विकास यासाठी कार्य करणारी एक सेवाभावी संस्था. स्थानिक समुदायासोबत सहकार्याने शाश्वत विकासाच्या उपक्रमांवर आमचा भर आहे.',
    defaultContentEn:
      'A public welfare organization working tirelessly across Nadarpur and surrounding rural regions for education, arts & culture, public health, environment, and social upliftment through active community cooperation.',
    displayOrder: 10,
  },
  {
    key: 'mission',
    nameMr: 'संस्थेचे ध्येय (Mission Quote)',
    nameEn: 'Mission Quote',
    defaultTitleMr: 'संस्थेचे ध्येय',
    defaultTitleEn: 'Sanstha Mission',
    defaultSubtitleMr: 'ध्येय धोरण',
    defaultSubtitleEn: 'Mission & Vision',
    defaultContentMr:
      '“संस्कृतीचे जतन, शिक्षणाचा प्रसार, आणि समृद्ध ग्रामीण विकास हीच आमची दिशा.”',
    defaultContentEn:
      '“Preserving culture, advancing education, and fostering sustainable rural progress is our core direction.”',
    displayOrder: 20,
  },
  {
    key: 'join_cta',
    nameMr: 'सहभाग आवाहन (Join CTA)',
    nameEn: 'Join Call-to-Action',
    defaultTitleMr: 'आपणही या परिवर्तनाच्या प्रवासाचा भाग व्हा',
    defaultTitleEn: 'Become Part of this Journey of Transformation',
    defaultSubtitleMr: 'सहकार्य आवाहन',
    defaultSubtitleEn: 'Call for Cooperation',
    defaultContentMr:
      'शिक्षण, आरोग्य, संस्कृती आणि ग्रामीण विकासासाठी आमच्यासोबत हातमिळवणी करा.',
    defaultContentEn:
      'Join hands with us for education, healthcare, cultural heritage, and rural empowerment.',
    displayOrder: 30,
  },
];

export const BUILTIN_ABOUT_PRESETS: BuiltinHomePreset[] = [
  {
    key: 'intro_genesis',
    nameMr: 'संस्थेची पार्श्वभूमी व स्थापना (Genesis & Origin)',
    nameEn: 'Genesis & Origin Story',
    defaultTitleMr: 'निष्पक्ष समाजकार्य, सांस्कृतिक संवर्धन आणि ग्रामीण स्वावलंबनाचा वसा',
    defaultTitleEn: 'Non-Partisan Social Action, Cultural Preservation & Grassroots Self-Reliance',
    defaultSubtitleMr: 'संस्था पार्श्वभूमी व स्थापना',
    defaultSubtitleEn: 'Genesis & Historical Origin',
    defaultContentMr:
      'श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था ही महाराष्ट्र राज्यातील छत्रपती संभाजीनगर (पूर्वीचे औरंगाबाद) जिल्ह्यातील कन्नड तालुक्यातील नादरपूर या ग्रामीण भागात स्थापन झालेली एक समर्पित, नोंदणीकृत सामाजिक संस्था आहे.\n\nसंस्थेची स्थापना २२ नोव्हेंबर २००२ रोजी झाली असून, संस्था नोंदणी कायदा १८६० व मुंबई सार्वजनिक विश्वस्त व्यवस्था अधिनियम १९५० अंतर्गत अधिकृतरीत्या नोंदणीकृत आहे.',
    defaultContentEn:
      'Shrikrushna Sanskrutik va Gramin Vikas Sanstha is an officially registered non-profit organization established at Nadarpur in Kannad block of Chhatrapati Sambhajinagar district.\n\nEstablished on 22nd November 2002 under the Societies Registration Act 1860 and Bombay Public Trusts Act 1950, working wholeheartedly for education, public health, art & cultural preservation, and welfare awareness.',
    displayOrder: 0,
  },
  {
    key: 'core_objective',
    nameMr: 'संस्थेचे मुख्य उद्दिष्ट (Core Objective)',
    nameEn: 'Core Objective & Philosophy',
    defaultTitleMr: 'संस्थेचे मुख्य उद्दिष्ट',
    defaultTitleEn: 'Our Core Objective',
    defaultSubtitleMr: 'ध्येय आणि उद्दिष्ट',
    defaultSubtitleEn: 'Mission & Purpose',
    defaultContentMr:
      'ग्रामीण व उपेक्षित घटकांतील नागरिकांना, विद्यार्थ्यांना व महिलांना सर्वांगीण विकासाची समान संधी उपलब्ध करून देणे.',
    defaultContentEn:
      'Providing equal opportunities and comprehensive development support to rural families, youth, and women across marginalized sections.',
    displayOrder: 10,
  },
  {
    key: 'future_roadmap',
    nameMr: 'भविष्यातील संकल्पित प्रकल्प (Future Roadmap)',
    nameEn: 'Future Roadmap & Milestones',
    defaultTitleMr: 'भविष्यातील संकल्पित प्रकल्प',
    defaultTitleEn: 'Future Roadmap & Milestones',
    defaultSubtitleMr: 'दूरदृष्टी आणि नियोजन',
    defaultSubtitleEn: 'Vision & Planning',
    defaultContentMr:
      'ग्रामीण डिजिटल ग्रंथालय व स्पर्धा परीक्षा मार्गदर्शन केंद्र\nमहिलांसाठी लघुउद्योग व कौशल्य विकास प्रशिक्षण केंद्र\nशेतकऱ्यांसाठी सेंद्रिय शेती व जलसंधारण कार्यशाळा',
    defaultContentEn:
      'Rural Digital Library & Competitive Examination Center\nSmall Enterprise & Skill Development Center for Women\nOrganic Farming & Water Conservation Workshops for Farmers',
    displayOrder: 20,
  },
  {
    key: 'jurisdiction_nadarpur',
    nameMr: 'स्थानिक कार्यक्षेत्र व कार्यालय (Local Base & Office)',
    nameEn: 'Local Base & Registered Office',
    defaultTitleMr: 'नादरपूर, कन्नड व छत्रपती संभाजीनगर (औरंगाबाद)',
    defaultTitleEn: 'Nadarpur, Kannad & Chhatrapati Sambhajinagar',
    defaultSubtitleMr: 'स्थानिक कार्यक्षेत्र व नोंदणीकृत कार्यालय',
    defaultSubtitleEn: 'Local Headquarters & Core Base',
    defaultContentMr:
      'कन्नड तालुक्यातील नादरपूर हे श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्थेचे नोंदणीकृत मुख्य कार्यालय असून येथून संपूर्ण परिसरातील ग्रामपंचायती, शाळा व वाड्या-वस्त्यांवर प्रत्यक्ष उपक्रम राबविले जातात.',
    defaultContentEn:
      'Nadarpur in Kannad taluka serves as the registered headquarters from where grassroots initiatives across neighboring gram panchayats, schools, and hamlets are directly implemented.',
    displayOrder: 30,
  },
];
