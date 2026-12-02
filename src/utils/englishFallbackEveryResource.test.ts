import test from 'node:test';
import assert from 'node:assert/strict';
import { mapPublicContentPayload } from '../mappers/public-content.ts';

test('English Fallback: Marathi-only row for EVERY resource produces non-empty English user strings', () => {
  const marathiOnlyPayload = {
    status: 'success',
    success: true,
    isAdminPreview: false,
    data: {
      officials: [{
        id: 1,
        name_mr: 'श्री. रमेश पाटील',
        name_en: '',
        role_mr: 'अध्यक्ष',
        role_en: '',
        bio_mr: 'संस्थापक विश्वस्त',
        bio_en: '',
        published: 1,
      }],
      initiatives: [{
        id: 'init-1',
        title_mr: 'ग्रामीण जलसंधारण',
        title_en: '',
        location_mr: 'नादरपूर',
        location_en: '',
        summary_mr: 'पाणी अडवा पाणी जिरवा',
        summary_en: '',
        description_mr: 'सविस्तर जलसंधारण प्रकल्प',
        description_en: '',
        published: 1,
      }],
      events: [{
        id: 1,
        title_mr: 'आरोग्य तपासणी शिबीर',
        title_en: '',
        event_date_text_mr: '१५ ऑगस्ट २०२६',
        event_date_text_en: '',
        venue_mr: 'प्राथमिक शाळा',
        venue_en: '',
        summary_mr: 'मोफत तपासणी',
        summary_en: '',
        description_mr: 'सर्व नागरिकांसाठी आरोग्य शिबीर',
        description_en: '',
        status: 'upcoming',
      }],
      albums: [{
        id: 1,
        title_mr: 'वार्षिक स्नेहसंमेलन',
        title_en: '',
        description_mr: 'सांस्कृतिक कार्यक्रम छायाचित्रे',
        description_en: '',
        published: 1,
      }],
      gallery: [{
        id: 1,
        title_mr: 'वृक्षारोपण मोहीम',
        title_en: '',
        caption_mr: '१००० झाडांची लागवड',
        caption_en: '',
        alt_text_mr: 'वृक्षारोपण छायाचित्र',
        alt_text_en: '',
        published: 1,
      }],
      videos: [{
        id: 1,
        title_mr: 'संस्था माहितीपट',
        title_en: '',
        description_mr: 'सामाजिक कार्याचा आढावा',
        description_en: '',
        duration_formatted: '०५:००',
        duration_formatted_en: '',
        published: 1,
      }],
      reports: [{
        id: 1,
        title_mr: 'वार्षिक अहवाल २०२५-२६',
        title_en: '',
        period_mr: '२०२५-२६',
        period_en: '',
        category_mr: 'वार्षिक अहवाल',
        category_en: '',
        summary_mr: 'लेखापरीक्षण अहवाल',
        summary_en: '',
        published: 1,
      }],
      announcements: [{
        id: 1,
        title_mr: 'नवीन उपक्रम घोषणा',
        title_en: '',
        event_date_mr: '१० नोव्हेंबर २०२६',
        event_date_en: '',
        summary_mr: 'महत्त्वाची सूचना',
        summary_en: '',
        content_mr: 'सर्व सदस्यांनी उपस्थित राहावे.',
        content_en: '',
        is_active: 1,
      }],
      contactInfo: {
        id: 1,
        address_mr: 'मु. पो. नादरपूर, ता. कन्नड',
        address_en: '',
        taluka_mr: 'कन्नड',
        taluka_en: '',
        district_mr: 'छत्रपती संभाजीनगर',
        district_en: '',
        state_mr: 'महाराष्ट्र',
        state_en: '',
        visiting_hours_mr: 'सकाळी १० ते संध्याकाळी ५',
        visiting_hours_en: '',
        reg_no_mr: 'एक १४६६८ (औ)',
        reg_no_en: '',
        secretary_name_mr: 'सविता निकम',
        secretary_name_en: '',
      },
      governmentSchemes: [{
        id: 'scheme-1',
        title_mr: 'संजय गांधी निराधार योजना',
        title_en: '',
        department_mr: 'सामाजिक न्याय विभाग',
        department_en: '',
        beneficiary_category_mr: 'निराधार व्यक्ती',
        beneficiary_category_en: '',
        summary_mr: 'मासिक आर्थिक सहाय्य',
        summary_en: '',
        eligibility_mr: 'उत्पन्न मर्यादा',
        eligibility_en: '',
        documents_required_mr: 'आधार कार्ड, उत्पन्न दाखला',
        documents_required_en: '',
        benefits_mr: 'दरमहा पेन्शन',
        benefits_en: '',
        published: 1,
      }],
      sitePages: [{
        id: 1,
        slug: 'about',
        title_mr: 'संस्थेविषयी परिचय',
        title_en: '',
        meta_description_mr: 'श्रीकृष्ण संस्थेचा इतिहास',
        meta_description_en: '',
        sections: [{
          id: 1,
          section_key: 'history',
          title_mr: 'इतिहास व पार्श्वभूमी',
          title_en: '',
          subtitle_mr: '२००५ पासून कार्यरत',
          subtitle_en: '',
          content_mr: 'संस्थेची स्थापना २००५ मध्ये झाली.',
          content_en: '',
          image_alt_mr: 'संस्था इमारत छायाचित्र',
          image_alt_en: '',
        }],
      }],
      pageSections: [{
        id: 1,
        section_key: 'overview',
        title_mr: 'संक्षिप्त आढावा',
        title_en: '',
        subtitle_mr: 'आमचे ध्येय',
        subtitle_en: '',
        content_mr: 'ग्रामीण सक्षमीकरण हेच आमचे उद्दिष्ट.',
        content_en: '',
        image_alt_mr: 'आढावा छायाचित्र',
        image_alt_en: '',
      }],
      siteSettings: [
        { key_name: 'hero_badge', value_mr: 'नोंदणीकृत संस्था', value_en: '' },
      ],
    },
  };

  const res = mapPublicContentPayload(marathiOnlyPayload);

  // 1. Officials
  const off = res.sansthaState.officials![0];
  assert.equal(off.nameEn, 'श्री. रमेश पाटील');
  assert.equal(off.roleEn, 'अध्यक्ष');
  assert.equal(off.bioEn, 'संस्थापक विश्वस्त');

  // 2. Initiatives
  const init = res.sansthaState.initiatives![0];
  assert.equal(init.titleEn, 'ग्रामीण जलसंधारण');
  assert.equal(init.locationEn, 'नादरपूर');
  assert.equal(init.summaryEn, 'पाणी अडवा पाणी जिरवा');
  assert.equal(init.descriptionEn, 'सविस्तर जलसंधारण प्रकल्प');

  // 3. Events
  const evt = res.sansthaState.events![0];
  assert.equal(evt.titleEn, 'आरोग्य तपासणी शिबीर');
  assert.equal(evt.eventDateTextEn, '१५ ऑगस्ट २०२६');
  assert.equal(evt.venueEn, 'प्राथमिक शाळा');
  assert.equal(evt.summaryEn, 'मोफत तपासणी');
  assert.equal(evt.descriptionEn, 'सर्व नागरिकांसाठी आरोग्य शिबीर');

  // 4. Albums
  const alb = res.sansthaState.albums![0];
  assert.equal(alb.titleEn, 'वार्षिक स्नेहसंमेलन');
  assert.equal(alb.descriptionEn, 'सांस्कृतिक कार्यक्रम छायाचित्रे');

  // 5. Gallery
  const gal = res.sansthaState.gallery![0];
  assert.equal(gal.titleEn, 'वृक्षारोपण मोहीम');
  assert.equal(gal.captionEn, '१००० झाडांची लागवड');
  assert.equal(gal.altTextEn, 'वृक्षारोपण छायाचित्र');

  // 6. Videos
  const vid = res.sansthaState.videos![0];
  assert.equal(vid.titleEn, 'संस्था माहितीपट');
  assert.equal(vid.descriptionEn, 'सामाजिक कार्याचा आढावा');
  assert.equal(vid.durationFormattedEn, '03:00');

  // 7. Reports
  const rep = res.sansthaState.reports![0];
  assert.equal(rep.titleEn, 'वार्षिक अहवाल २०२५-२६');
  assert.equal(rep.periodEn, '२०२५-२६');
  assert.equal(rep.categoryEn, 'Report');
  assert.equal(rep.summaryEn, 'लेखापरीक्षण अहवाल');

  // 8. Announcements
  const ann = res.sansthaState.announcements![0];
  assert.equal(ann.titleEn, 'नवीन उपक्रम घोषणा');
  assert.equal(ann.dateEn, '१० नोव्हेंबर २०२६');
  assert.equal(ann.summaryEn, 'महत्त्वाची सूचना');
  assert.equal(ann.contentEn, 'सर्व सदस्यांनी उपस्थित राहावे.');

  // 9. Contact Info
  const c = res.sansthaState.contactInfo!;
  assert.equal(c.addressEn, 'मु. पो. नादरपूर, ता. कन्नड');
  assert.equal(c.talukaEn, 'कन्नड');
  assert.equal(c.districtEn, 'छत्रपती संभाजीनगर');
  assert.equal(c.stateEn, 'Maharashtra');
  assert.equal(c.visitingHoursEn, 'सकाळी १० ते संध्याकाळी ५');
  assert.equal(c.regNoEn, 'एक १४६६८ (औ)');
  assert.equal(c.secretaryNameEn, 'सविता निकम');

  // 10. Government Schemes
  const sch = res.governmentSchemes[0];
  assert.equal(sch.titleEn, 'संजय गांधी निराधार योजना');
  assert.equal(sch.departmentEn, 'सामाजिक न्याय विभाग');
  assert.equal(sch.beneficiaryCategoryEn, 'निराधार व्यक्ती');
  assert.equal(sch.summaryEn, 'मासिक आर्थिक सहाय्य');
  assert.equal(sch.eligibilityEn, 'उत्पन्न मर्यादा');
  assert.equal(sch.documentsRequiredEn, 'आधार कार्ड, उत्पन्न दाखला');
  assert.equal(sch.benefitsEn, 'दरमहा पेन्शन');

  // 11. Site Pages
  const sp = res.sitePages![0];
  assert.equal(sp.titleEn, 'संस्थेविषयी परिचय');
  assert.equal(sp.metaDescriptionEn, 'श्रीकृष्ण संस्थेचा इतिहास');
  assert.equal(sp.sections![0].titleEn, 'इतिहास व पार्श्वभूमी');
  assert.equal(sp.sections![0].subtitleEn, '२००५ पासून कार्यरत');
  assert.equal(sp.sections![0].contentEn, 'संस्थेची स्थापना २००५ मध्ये झाली.');
  assert.equal(sp.sections![0].imageAltEn, 'संस्था इमारत छायाचित्र');

  // 12. Page Sections
  const ps = res.pageSections![0];
  assert.equal(ps.titleEn, 'संक्षिप्त आढावा');
  assert.equal(ps.subtitleEn, 'आमचे ध्येय');
  assert.equal(ps.contentEn, 'ग्रामीण सक्षमीकरण हेच आमचे उद्दिष्ट.');
  assert.equal(ps.imageAltEn, 'आढावा छायाचित्र');

  // 13. Site Settings
  const st = res.siteSettings.hero_badge;
  assert.equal(st.en, 'नोंदणीकृत संस्था');
});
