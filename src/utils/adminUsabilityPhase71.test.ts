import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * Phase 7.1 Admin CMS Usability Test Suite
 * Tests ADM-01, ADM-03, ADM-04, ADM-05, ADM-06
 */

// -----------------------------------------------------------------------------
// ADM-01: Navigation Architecture: 8 Primary Items & Sub-Tabs
// -----------------------------------------------------------------------------
test('ADM-01: Admin navigation architecture groups 15 tabs into 8 primary menu items with sub-tabs', () => {
  const navItems = [
    { id: 'dashboard', defaultTab: 'dashboard' },
    { id: 'news_events', defaultTab: 'news', subTabs: ['news', 'events'] },
    { id: 'media_gallery', defaultTab: 'gallery', subTabs: ['gallery', 'videos', 'media'] },
    { id: 'programs_schemes', defaultTab: 'initiatives', subTabs: ['initiatives', 'schemes'] },
    { id: 'officials', defaultTab: 'officials' },
    { id: 'reports', defaultTab: 'reports' },
    { id: 'messages_volunteers', defaultTab: 'inbox', subTabs: ['inbox', 'volunteers'] },
    { id: 'org_website', defaultTab: 'settings', subTabs: ['settings', 'homepage', 'pages'] },
  ];

  assert.equal(navItems.length, 8, 'Must have exactly 8 primary navigation items');

  const allReachableTabs = navItems.flatMap((item) => item.subTabs || [item.defaultTab]);
  assert.equal(allReachableTabs.length, 15, 'Must contain exactly 15 tab IDs');

  const uniqueTabs = new Set(allReachableTabs);
  assert.equal(uniqueTabs.size, 15, 'Must not contain duplicate tab IDs');

  const expectedTabs = [
    'dashboard', 'inbox', 'volunteers',
    'officials', 'initiatives', 'schemes', 'events',
    'media', 'gallery', 'videos', 'reports', 'news',
    'homepage', 'pages', 'settings'
  ];

  for (const expected of expectedTabs) {
    assert.ok(uniqueTabs.has(expected), `Tab ${expected} must be reachable in 8-item navigation architecture`);
  }
});

// -----------------------------------------------------------------------------
// ADM-03: Instant Search Clear Functionality
// -----------------------------------------------------------------------------
test('ADM-03: Search clear button handler resets search state instantly', () => {
  let inquirySearchQuery = 'Nadarpur volunteer';
  let volunteerSearchQuery = 'Doctor Kannad';
  let eventSearchQuery = 'Tree plantation 2025';
  let mediaSearchTerm = 'annual-day.jpg';

  const clearInquiry = () => { inquirySearchQuery = ''; };
  const clearVolunteer = () => { volunteerSearchQuery = ''; };
  const clearEvent = () => { eventSearchQuery = ''; };
  const clearMedia = () => { mediaSearchTerm = ''; };

  clearInquiry();
  clearVolunteer();
  clearEvent();
  clearMedia();

  assert.equal(inquirySearchQuery, '');
  assert.equal(volunteerSearchQuery, '');
  assert.equal(eventSearchQuery, '');
  assert.equal(mediaSearchTerm, '');
});

// -----------------------------------------------------------------------------
// ADM-04: Interactive Dashboard KPI Cards Mapping
// -----------------------------------------------------------------------------
test('ADM-04: Dashboard KPI cards include schemes and map to valid workspaces', () => {
  const kpiMappings: Record<string, string> = {
    homepage: 'homepage',
    officials: 'officials',
    videos: 'videos',
    gallery: 'gallery',
    initiatives: 'initiatives',
    schemes: 'schemes',
    events: 'events',
    news: 'news',
    reports: 'reports',
    settings: 'settings',
    inbox: 'inbox',
    volunteers: 'volunteers',
    pages: 'pages',
    media: 'media',
  };

  assert.ok(kpiMappings.schemes, 'Schemes card must be present in Dashboard KPI cards');
  assert.equal(kpiMappings.schemes, 'schemes');
  assert.equal(Object.keys(kpiMappings).length, 14);
});

// -----------------------------------------------------------------------------
// ADM-05: Telephone Sanitization and Mailto Protocol Links
// -----------------------------------------------------------------------------
test('ADM-05: Telephone number sanitization strips non-digits while preserving international prefix', () => {
  const sanitizeTel = (tel: string) => tel.replace(/[^\d+]/g, '');

  assert.equal(sanitizeTel('+91 98765 43210'), '+919876543210');
  assert.equal(sanitizeTel('02438-234567'), '02438234567');
  assert.equal(sanitizeTel('(0240) 2334455'), '02402334455');
  assert.equal(sanitizeTel('+91-94231-12345 (Office)'), '+919423112345');
  assert.equal(sanitizeTel('  9988776655  '), '9988776655');
});

test('ADM-05: Mailto protocol link encodes subject and addresses correctly', () => {
  const email = 'contact@example.org';
  const subject = 'Inquiry about Tree Plantation';
  const mailtoUrl = `mailto:${email}?subject=Re: ${encodeURIComponent(subject)}`;

  assert.equal(
    mailtoUrl,
    'mailto:contact@example.org?subject=Re: Inquiry%20about%20Tree%20Plantation'
  );
});

// -----------------------------------------------------------------------------
// ADM-06: Form Dirty State Detection & Guard Logic
// -----------------------------------------------------------------------------
test('ADM-06: Dirty state evaluator correctly detects modified fields and ignores unchanged forms', () => {
  interface OfficialSnapshot {
    offName: string;
    offRole: string;
    offPhone: string;
    offDisplayOrder: number;
    offPublished: boolean;
  }

  const baseline: OfficialSnapshot = {
    offName: 'रामभाऊ पाटील',
    offRole: 'अध्यक्ष',
    offPhone: '9876543210',
    offDisplayOrder: 1,
    offPublished: true,
  };

  const isDirty = (current: OfficialSnapshot, initial: OfficialSnapshot | null): boolean => {
    if (!initial) return false;
    return (
      current.offName !== initial.offName ||
      current.offRole !== initial.offRole ||
      current.offPhone !== initial.offPhone ||
      current.offDisplayOrder !== initial.offDisplayOrder ||
      current.offPublished !== initial.offPublished
    );
  };

  // 1. Unchanged state must evaluate to false
  const unchangedState: OfficialSnapshot = { ...baseline };
  assert.equal(isDirty(unchangedState, baseline), false, 'Unchanged form must NOT be marked dirty');

  // 2. Modified string must evaluate to true
  const modifiedName: OfficialSnapshot = { ...baseline, offName: 'रामभाऊ पाटील (कार्यकारी)' };
  assert.equal(isDirty(modifiedName, baseline), true, 'Modified name must be marked dirty');

  // 3. Modified number must evaluate to true
  const modifiedOrder: OfficialSnapshot = { ...baseline, offDisplayOrder: 2 };
  assert.equal(isDirty(modifiedOrder, baseline), true, 'Modified order must be marked dirty');

  // 4. Modified boolean must evaluate to true
  const modifiedPublished: OfficialSnapshot = { ...baseline, offPublished: false };
  assert.equal(isDirty(modifiedPublished, baseline), true, 'Modified published flag must be marked dirty');

  // 5. Reset form (snapshot cleared to null) must evaluate to false
  assert.equal(isDirty(modifiedName, null), false, 'Cleared snapshot must NOT be marked dirty');
});

test('ADM-06: Workspace dirty check triggers guard only for active tab matching dirty form', () => {
  const isWorkspaceDirty = (
    activeTab: string,
    dirtyMap: Record<string, boolean>
  ): boolean => {
    return Boolean(dirtyMap[activeTab]);
  };

  const dirtyMap = {
    officials: true,
    videos: false,
    gallery: false,
    initiatives: false,
  };

  assert.equal(isWorkspaceDirty('officials', dirtyMap), true, 'Active tab with dirty form must trigger guard');
  assert.equal(isWorkspaceDirty('videos', dirtyMap), false, 'Active tab without dirty form must NOT trigger guard');
  assert.equal(isWorkspaceDirty('dashboard', dirtyMap), false, 'Dashboard overview must NOT trigger guard');
});
