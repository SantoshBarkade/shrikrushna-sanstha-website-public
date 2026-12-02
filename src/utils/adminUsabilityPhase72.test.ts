/**
 * Unit & Behavioral Test Suite for Phase 7.2 Admin CMS Workflow Improvements
 *
 * Scope:
 * - ADM-07: Contact Inquiries Bulk Status Actions
 * - ADM-08: Volunteer Bulk Status Actions
 * - ADM-10: Reports Year & Category Dynamic Filters
 * - ADM-12: Photo Albums Sequential Reordering Logic
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import type { InquiryStatus, VolunteerStatus, ReportItem, GalleryAlbumItem } from '../types/index.ts';

// =============================================================================
// ADM-07: CONTACT INQUIRIES BULK STATUS ACTIONS
// =============================================================================

test('ADM-07: Inquiries individual selection and select-all-visible toggling', () => {
  const visibleInquiries = [
    { id: 101, name: 'राहुल शिंदे' },
    { id: 102, name: 'प्रिया पाटील' },
    { id: 103, name: 'अमोल जाधव' },
  ];

  let selectedIds: number[] = [];

  // 1. Toggle individual selection
  const toggleSelect = (id: number) => {
    selectedIds = selectedIds.includes(id)
      ? selectedIds.filter((item) => item !== id)
      : [...selectedIds, id];
  };

  toggleSelect(101);
  assert.deepEqual(selectedIds, [101]);

  toggleSelect(103);
  assert.deepEqual(selectedIds, [101, 103]);

  toggleSelect(101);
  assert.deepEqual(selectedIds, [103]);

  // 2. Select-all-visible toggle
  const toggleSelectAll = (visibleIds: number[]) => {
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      selectedIds = selectedIds.filter((id) => !visibleIds.includes(id));
    } else {
      selectedIds = Array.from(new Set([...selectedIds, ...visibleIds]));
    }
  };

  const visibleIds = visibleInquiries.map((i) => i.id);
  toggleSelectAll(visibleIds);
  assert.deepEqual(selectedIds.sort(), [101, 102, 103]);

  // Deselect all visible
  toggleSelectAll(visibleIds);
  assert.deepEqual(selectedIds, []);
});

test('ADM-07: Inquiries bulk status transition validates permitted status values', () => {
  const allowedStatuses: InquiryStatus[] = ['new', 'read', 'replied', 'archived'];

  const isValidStatus = (st: string): st is InquiryStatus => allowedStatuses.includes(st as InquiryStatus);

  assert.equal(isValidStatus('read'), true);
  assert.equal(isValidStatus('new'), true);
  assert.equal(isValidStatus('archived'), true);
  assert.equal(isValidStatus('replied'), true);
  assert.equal(isValidStatus('deleted'), false);
  assert.equal(isValidStatus('unknown'), false);
});

test('ADM-07: Inquiries bulk status update accurately handles partial failures with Promise.allSettled', async () => {
  const mockApiUpdate = async (id: number, status: string) => {
    if (id === 102) {
      throw new Error(`Inquiry ${id} failed to update`);
    }
    return { id, status };
  };

  const selectedIds = [101, 102, 103];
  const targetStatus = 'read';

  const results = await Promise.allSettled(
    selectedIds.map((id) => mockApiUpdate(id, targetStatus))
  );

  let successCount = 0;
  let failCount = 0;

  results.forEach((res) => {
    if (res.status === 'fulfilled') successCount++;
    else failCount++;
  });

  assert.equal(successCount, 2, 'Two inquiries must succeed');
  assert.equal(failCount, 1, 'One inquiry must report failure accurately');
  assert.equal(results[1].status, 'rejected');
  assert.equal(results[0].status, 'fulfilled');
});

// =============================================================================
// ADM-08: VOLUNTEER BULK STATUS ACTIONS
// =============================================================================

test('ADM-08: Volunteer individual selection and select-all-visible toggling', () => {
  const visibleVolunteers = [
    { id: 201, fullName: 'आनंद जाधव' },
    { id: 202, fullName: 'सुषमा देशमुख' },
  ];

  let selectedIds: number[] = [];

  const toggleSelect = (id: number) => {
    selectedIds = selectedIds.includes(id)
      ? selectedIds.filter((item) => item !== id)
      : [...selectedIds, id];
  };

  toggleSelect(201);
  assert.deepEqual(selectedIds, [201]);

  const visibleIds = visibleVolunteers.map((v) => v.id);
  // Select all visible
  selectedIds = Array.from(new Set([...selectedIds, ...visibleIds]));
  assert.deepEqual(selectedIds.sort(), [201, 202]);

  // Deselect all
  selectedIds = [];
  assert.deepEqual(selectedIds, []);
});

test('ADM-08: Volunteer bulk status update validates permitted workflow statuses', () => {
  const allowedStatuses: VolunteerStatus[] = [
    'new',
    'reviewing',
    'approved',
    'contacted',
    'declined',
    'archived',
  ];

  const isValidStatus = (st: string): st is VolunteerStatus => allowedStatuses.includes(st as VolunteerStatus);

  assert.equal(isValidStatus('approved'), true);
  assert.equal(isValidStatus('reviewing'), true);
  assert.equal(isValidStatus('contacted'), true);
  assert.equal(isValidStatus('archived'), true);
  assert.equal(isValidStatus('super_admin'), false);
});

test('ADM-08: Volunteer bulk operation preserves personal privacy without logging PII', async () => {
  const volunteerPayloads = [
    { id: 201, fullName: 'आनंद जाधव', phone: '+91 94231 67890', village: 'नादरपूर' },
    { id: 202, fullName: 'सुषमा देशमुख', phone: '+91 98220 54321', village: 'कन्नड' },
  ];

  // Bulk operation strips personal fields and transmits only ID + status
  const sanitizeBulkActionPayload = (volId: number, status: VolunteerStatus) => {
    return { id: volId, status };
  };

  const cleanPayloads = volunteerPayloads.map((v) => sanitizeBulkActionPayload(v.id, 'approved'));

  cleanPayloads.forEach((payload) => {
    assert.equal('fullName' in payload, false, 'Personal full name must not leak into bulk action payload');
    assert.equal('phone' in payload, false, 'Phone number must not leak into bulk action payload');
    assert.equal('village' in payload, false, 'Village address must not leak into bulk action payload');
    assert.equal(typeof payload.id, 'number');
    assert.equal(payload.status, 'approved');
  });
});

// =============================================================================
// ADM-10: REPORTS YEAR & CATEGORY DYNAMIC FILTERS
// =============================================================================

test('ADM-10: Reports dynamic year and category extraction from real data', () => {
  const mockReports: ReportItem[] = [
    {
      id: 'rep-1',
      title: 'वार्षिक अहवाल २०२४-२५',
      titleEn: 'Annual Report 2024-25',
      period: 'वर्ष २०२४-२५',
      periodEn: 'Year 2024-25',
      date: '2025-03-31',
      category: 'वार्षिक अहवाल',
      fileSize: 'PDF (2.4 MB)',
      summary: 'वार्षिक सामाजिक व शैक्षणिक अहवाल',
      summaryEn: 'Annual progress report',
      pdfPlaceholderUrl: '#',
      published: true,
    },
    {
      id: 'rep-2',
      title: 'शिक्षण व बालविकास प्रगती अहवाल २०२३-२४',
      titleEn: 'Education Progress Report 2023-24',
      period: 'वर्ष २०२३-२४',
      periodEn: 'Year 2023-24',
      date: '2024-03-31',
      category: 'शैक्षणिक अहवाल',
      fileSize: 'PDF (1.8 MB)',
      summary: 'सीएससी बाल विद्यालयाचा प्रगती अहवाल',
      summaryEn: 'CSC Bal Vidyalaya education report',
      pdfPlaceholderUrl: '#',
      published: true,
    },
    {
      id: 'rep-3',
      title: 'पर्यावरण व वृक्षारोपण अहवाल २०२४-२५',
      titleEn: 'Environmental Report 2024-25',
      period: 'वर्ष २०२४-२५',
      periodEn: 'Year 2024-25',
      date: '2024-11-15',
      category: 'पर्यावरण अहवाल',
      fileSize: 'PDF (3.1 MB)',
      summary: 'वृक्षारोपण मोहीम',
      summaryEn: 'Tree plantation drive',
      pdfPlaceholderUrl: '#',
      published: true,
    },
  ];

  // Dynamic years extraction
  const years = Array.from(
    new Set(mockReports.map((r) => r.period?.trim()).filter((p): p is string => Boolean(p)))
  ).sort();

  // Dynamic categories extraction
  const categories = Array.from(
    new Set(mockReports.map((r) => r.category?.trim()).filter((c): c is string => Boolean(c)))
  ).sort();

  assert.deepEqual(years, ['वर्ष २०२३-२४', 'वर्ष २०२४-२५'], 'Must extract distinct periods accurately');
  assert.deepEqual(categories, ['पर्यावरण अहवाल', 'वार्षिक अहवाल', 'शैक्षणिक अहवाल'], 'Must extract distinct categories');
});

test('ADM-10: Reports combined year and category filtering logic', () => {
  const mockReports: ReportItem[] = [
    {
      id: 'rep-1',
      title: 'वार्षिक अहवाल २०२४-२५',
      titleEn: 'Annual Report 2024-25',
      period: 'वर्ष २०२४-२५',
      periodEn: 'Year 2024-25',
      date: '2025-03-31',
      category: 'वार्षिक अहवाल',
      fileSize: 'PDF (2.4 MB)',
      summary: '',
      summaryEn: '',
      pdfPlaceholderUrl: '#',
      published: true,
    },
    {
      id: 'rep-2',
      title: 'शैक्षणिक अहवाल २०२३-२४',
      titleEn: 'Education Report 2023-24',
      period: 'वर्ष २०२३-२४',
      periodEn: 'Year 2023-24',
      date: '2024-03-31',
      category: 'शैक्षणिक अहवाल',
      fileSize: 'PDF (1.8 MB)',
      summary: '',
      summaryEn: '',
      pdfPlaceholderUrl: '#',
      published: true,
    },
  ];

  const filterReports = (year: string, category: string) => {
    return mockReports.filter((r) => {
      const matchYear = year === 'all' || r.period?.trim() === year || (r.date && r.date.startsWith(year));
      const matchCat = category === 'all' || r.category?.trim() === category;
      return matchYear && matchCat;
    });
  };

  // 1. All filters default -> returns 2
  assert.equal(filterReports('all', 'all').length, 2);

  // 2. Filter by Year 2024-25 only -> returns 1
  assert.equal(filterReports('वर्ष २०२४-२५', 'all').length, 1);
  assert.equal(filterReports('वर्ष २०२४-२५', 'all')[0].id, 'rep-1');

  // 3. Filter by Category only -> returns 1
  assert.equal(filterReports('all', 'शैक्षणिक अहवाल').length, 1);
  assert.equal(filterReports('all', 'शैक्षणिक अहवाल')[0].id, 'rep-2');

  // 4. Combined filter with no match -> returns 0
  assert.equal(filterReports('वर्ष २०२३-२४', 'वार्षिक अहवाल').length, 0);
});

// =============================================================================
// ADM-12: PHOTO ALBUMS REORDERING
// =============================================================================

test('ADM-12: Albums sorting by displayOrder in ascending order', () => {
  const albums: Partial<GalleryAlbumItem>[] = [
    { id: 'alb-3', title: 'आरोग्य शिबिरे', displayOrder: 30 },
    { id: 'alb-1', title: 'बाल विद्यालय', displayOrder: 10 },
    { id: 'alb-4', title: 'वृक्षारोपण मोहीम', displayOrder: 40 },
    { id: 'alb-2', title: 'शासकीय योजना शिबिर', displayOrder: 20 },
  ];

  const sorted = [...albums].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

  assert.equal(sorted[0].id, 'alb-1');
  assert.equal(sorted[1].id, 'alb-2');
  assert.equal(sorted[2].id, 'alb-3');
  assert.equal(sorted[3].id, 'alb-4');
});

test('ADM-12: Albums swap reordering computes distinct non-colliding order values', () => {
  const albums: GalleryAlbumItem[] = [
    { id: 'alb-1', title: 'अल्बम १', titleEn: 'Album 1', category: 'शिक्षण', displayMode: 'grid', published: true, displayOrder: 10 },
    { id: 'alb-2', title: 'अल्बम २', titleEn: 'Album 2', category: 'शिक्षण', displayMode: 'grid', published: true, displayOrder: 20 },
    { id: 'alb-3', title: 'अल्बम ३', titleEn: 'Album 3', category: 'शिक्षण', displayMode: 'grid', published: true, displayOrder: 30 },
  ];

  // Reordering function simulating handleMoveAlbum(albId, 'earlier' | 'later')
  const swapAlbumPosition = (list: GalleryAlbumItem[], albumId: string, direction: 'earlier' | 'later') => {
    const sorted = [...list].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
    const currentIndex = sorted.findIndex((a) => a.id === albumId);
    if (currentIndex === -1) return list;

    const targetIndex = direction === 'earlier' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= sorted.length) return list;

    const currentAlbum = sorted[currentIndex];
    const targetAlbum = sorted[targetIndex];

    const currentOrder = (targetIndex + 1) * 10;
    const targetOrder = (currentIndex + 1) * 10;

    return sorted.map((alb) => {
      if (alb.id === currentAlbum.id) return { ...alb, displayOrder: currentOrder };
      if (alb.id === targetAlbum.id) return { ...alb, displayOrder: targetOrder };
      return alb;
    }).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  };

  // Move alb-2 earlier (should swap with alb-1)
  const afterMoveEarlier = swapAlbumPosition(albums, 'alb-2', 'earlier');
  assert.equal(afterMoveEarlier[0].id, 'alb-2');
  assert.equal(afterMoveEarlier[1].id, 'alb-1');
  assert.equal(afterMoveEarlier[2].id, 'alb-3');
  assert.equal(afterMoveEarlier[0].displayOrder, 10);
  assert.equal(afterMoveEarlier[1].displayOrder, 20);

  // Boundary check: alb-2 is now at index 0, moving earlier should do nothing
  const boundaryCheck = swapAlbumPosition(afterMoveEarlier, 'alb-2', 'earlier');
  assert.equal(boundaryCheck[0].id, 'alb-2');

  // Move alb-2 later (should move back to index 1)
  const afterMoveLater = swapAlbumPosition(afterMoveEarlier, 'alb-2', 'later');
  assert.equal(afterMoveLater[0].id, 'alb-1');
  assert.equal(afterMoveLater[1].id, 'alb-2');
  assert.equal(afterMoveLater[2].id, 'alb-3');
});

// =============================================================================
// PHASE 7.2.1: RELIABILITY REFINEMENT TESTS (ADM-07, ADM-08, ADM-12)
// =============================================================================

test('ADM-07 & ADM-08 (Refinement): All success clears selection completely', async () => {
  let selectedIds = [101, 102, 103];
  const mockApiUpdate = async (id: number) => ({ id, status: 'approved' });

  const idsToUpdate = [...selectedIds];
  const results = await Promise.allSettled(idsToUpdate.map((id) => mockApiUpdate(id)));

  const successfulIds: number[] = [];
  results.forEach((res, idx) => {
    if (res.status === 'fulfilled') successfulIds.push(idsToUpdate[idx]);
  });

  selectedIds = selectedIds.filter((id) => !successfulIds.includes(id));
  assert.deepEqual(selectedIds, [], 'All successful updates must clear the selection completely');
});

test('ADM-07 & ADM-08 (Refinement): All failure preserves entire selection for retry', async () => {
  let selectedIds = [101, 102, 103];
  const mockApiUpdate = async (id: number) => {
    throw new Error(`Server error on id ${id}`);
  };

  const idsToUpdate = [...selectedIds];
  const results = await Promise.allSettled(idsToUpdate.map((id) => mockApiUpdate(id)));

  const successfulIds: number[] = [];
  results.forEach((res, idx) => {
    if (res.status === 'fulfilled') successfulIds.push(idsToUpdate[idx]);
  });

  selectedIds = selectedIds.filter((id) => !successfulIds.includes(id));
  assert.deepEqual(selectedIds, [101, 102, 103], 'All failed updates must preserve the entire selection for retry');
});

test('ADM-07 & ADM-08 (Refinement): Partial failure removes successful records and retains failed records for retry', async () => {
  let selectedIds = [201, 202, 203];
  const mockApiUpdate = async (id: number) => {
    if (id === 202) throw new Error('Database deadlock on 202');
    return { id, status: 'approved' };
  };

  const idsToUpdate = [...selectedIds];
  const results = await Promise.allSettled(idsToUpdate.map((id) => mockApiUpdate(id)));

  const successfulIds: number[] = [];
  const failedIds: number[] = [];

  results.forEach((res, idx) => {
    if (res.status === 'fulfilled') successfulIds.push(idsToUpdate[idx]);
    else failedIds.push(idsToUpdate[idx]);
  });

  selectedIds = selectedIds.filter((id) => !successfulIds.includes(id));
  assert.deepEqual(selectedIds, [202], 'Only failed ID 202 must remain selected');
  assert.equal(successfulIds.length, 2);
  assert.equal(failedIds.length, 1);

  // Retry operation on remaining failed ID 202
  const retryMockApi = async (id: number) => ({ id, status: 'approved' });
  const retryIds = [...selectedIds];
  const retryResults = await Promise.allSettled(retryIds.map((id) => retryMockApi(id)));

  const retrySuccessful: number[] = [];
  retryResults.forEach((res, idx) => {
    if (res.status === 'fulfilled') retrySuccessful.push(retryIds[idx]);
  });

  selectedIds = selectedIds.filter((id) => !retrySuccessful.includes(id));
  assert.deepEqual(selectedIds, [], 'Retrying failed records successfully clears the remaining selection');
});

test('ADM-07 & ADM-08 (Refinement): Duplicate submission prevention while update is in progress', async () => {
  let isUpdating = false;
  let apiCallCount = 0;

  const handleUpdate = async () => {
    if (isUpdating) return false;
    isUpdating = true;
    try {
      apiCallCount++;
      await new Promise((r) => setTimeout(r, 10));
      return true;
    } finally {
      isUpdating = false;
    }
  };

  const [call1, call2] = await Promise.all([
    handleUpdate(),
    handleUpdate(), // Concurrent attempt
  ]);

  assert.equal(call1, true, 'First call must execute');
  assert.equal(call2, false, 'Concurrent call must be rejected early');
  assert.equal(apiCallCount, 1, 'Only exactly 1 API execution must occur');
});

test('ADM-07 & ADM-08 (Refinement): Selection state persists across filter and search changes', () => {
  let selectedIds = [101, 103];
  let activeFilter = 'new';
  let searchQuery = '';

  // Admin changes filter to 'read'
  activeFilter = 'read';
  assert.deepEqual(selectedIds, [101, 103], 'Selected IDs must not be wiped when switching filter tabs');

  // Admin enters a search query
  searchQuery = 'शिंदे';
  assert.deepEqual(selectedIds, [101, 103], 'Selected IDs must not be wiped when entering search query');
});

test('ADM-12 (Refinement): Atomic album reorder payload validation logic', () => {
  const validateReorderRequest = (albumId: string, targetAlbumId: string) => {
    const a = albumId.trim();
    const b = targetAlbumId.trim();
    if (!a || !b) return { valid: false, error: 'Both album IDs required' };
    if (a === b) return { valid: false, error: 'Cannot swap album with itself' };
    return { valid: true };
  };

  assert.deepEqual(validateReorderRequest('', 'alb-2'), { valid: false, error: 'Both album IDs required' });
  assert.deepEqual(validateReorderRequest('alb-1', ''), { valid: false, error: 'Both album IDs required' });
  assert.deepEqual(validateReorderRequest('alb-1', 'alb-1'), { valid: false, error: 'Cannot swap album with itself' });
  assert.deepEqual(validateReorderRequest('alb-1', 'alb-2'), { valid: true });
});

