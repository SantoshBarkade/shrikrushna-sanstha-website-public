-- ============================================================================
-- Idempotent Database Upgrade: Seed missing 'home' record in site_pages
-- Safe to run multiple times; does not overwrite or duplicate existing records.
-- ============================================================================

INSERT INTO `site_pages` (`slug`, `title_mr`, `title_en`, `meta_description_mr`, `meta_description_en`, `is_published`) VALUES
(
  'home',
  'श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था | नादरपूर, ता. कन्नड, जि. छत्रपती संभाजीनगर',
  'Shrikrushna Sanstha | Rural Development & Social Welfare, Nadarpur, Kannad',
  'श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था, नादरपूर, ता. कन्नड, जि. छत्रपती संभाजीनगर. ग्रामीण भागातील शिक्षण, आरोग्य, महिला सक्षमीकरण, पर्यावरण संवर्धन आणि समाजकल्याण उपक्रम.',
  'Official portal of Shrikrushna Sanskrutik va Gramin Vikas Sanstha, Nadarpur, Kannad, Chhatrapati Sambhajinagar. Dedicated to rural education, healthcare, and community empowerment.',
  1
)
ON DUPLICATE KEY UPDATE `slug` = `slug`;
