import { API_BASE, authFetch } from './client.ts';
import type {
  ContactInquiry,
  InquiryCounts,
  InquiryStatus,
  VolunteerRegistration,
  VolunteerCounts,
  VolunteerStatus,
} from '../types/index.ts';
import { mapInquiryFromDb, mapVolunteerFromDb } from '../mappers/inquiries-volunteers.ts';

/**
 * Public contact inquiry submission (No Bearer token attached):
 */
export async function submitInquiry(data: {
  name: string;
  contact: string;
  subject: string;
  message: string;
  website?: string;
}): Promise<any> {
  const response = await fetch(`${API_BASE}/content.php?resource=inquiries`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(data),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.message || 'Submission failed');
  }
  return result;
}

/**
 * Public volunteer registration submission (No Bearer token attached):
 * POST /api/content.php?resource=volunteers
 */
export async function submitVolunteer(data: {
  fullName: string;
  phone: string;
  email?: string;
  village: string;
  taluka?: string;
  district?: string;
  ageBracket?: string;
  gender?: string;
  areasOfInterest: string[];
  availability?: string;
  message?: string;
  website?: string;
}): Promise<{ success: boolean; message: string; volunteerId?: number }> {
  const response = await fetch(`${API_BASE}/content.php?resource=volunteers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(data),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.message || 'Registration failed');
  }
  return result;
}

/**
 * Protected administrative inquiry read: Fetch contact inquiries with optional filtering and search.
 * GET /api/content.php?resource=inquiries
 */
export async function getInquiries(params?: {
  status?: string;
  q?: string;
}): Promise<{ inquiries: ContactInquiry[]; counts?: InquiryCounts }> {
  const searchParams = new URLSearchParams();
  searchParams.set('resource', 'inquiries');
  if (params?.status && params.status !== 'all') {
    searchParams.set('status', params.status);
  }
  if (params?.q) {
    searchParams.set('q', params.q);
  }

  const response = await authFetch(`/content.php?${searchParams.toString()}`);
  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to fetch inquiries (HTTP ${response.status})`);
  }

  const rawList = Array.isArray(data.data) ? data.data : [];
  const inquiries = rawList.map(mapInquiryFromDb);

  return {
    inquiries,
    counts: data.counts,
  };
}

/**
 * Protected administrative inquiry update: Update status or notes.
 * PUT /api/content.php?resource=inquiries&id=:id
 */
export async function updateInquiryStatus(
  id: number | string,
  status: InquiryStatus,
  adminNotes?: string
): Promise<ContactInquiry> {
  const payload: Record<string, any> = { status };
  if (adminNotes !== undefined) {
    payload.admin_notes = adminNotes;
  }

  const response = await authFetch(`/content.php?resource=inquiries&id=${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to update inquiry status (HTTP ${response.status})`);
  }

  return mapInquiryFromDb(data.data);
}

/**
 * Protected administrative inquiry deletion.
 * DELETE /api/content.php?resource=inquiries&id=:id
 */
export async function deleteInquiry(id: number | string): Promise<{ success: boolean; message?: string }> {
  const response = await authFetch(`/content.php?resource=inquiries&id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to delete inquiry (HTTP ${response.status})`);
  }

  return { success: true, message: data.message };
}

/**
 * Protected administrative volunteer read: Fetch volunteer registrations with optional filtering and search.
 * GET /api/content.php?resource=volunteers
 */
export async function getVolunteers(params?: {
  status?: string;
  q?: string;
}): Promise<{ volunteers: VolunteerRegistration[]; counts?: VolunteerCounts }> {
  const searchParams = new URLSearchParams();
  searchParams.set('resource', 'volunteers');
  if (params?.status && params.status !== 'all') {
    searchParams.set('status', params.status);
  }
  if (params?.q) {
    searchParams.set('q', params.q);
  }

  const response = await authFetch(`/content.php?${searchParams.toString()}`);
  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to fetch volunteers (HTTP ${response.status})`);
  }

  const rawList = Array.isArray(data.data) ? data.data : [];
  const volunteers = rawList.map(mapVolunteerFromDb);

  return {
    volunteers,
    counts: data.counts,
  };
}

/**
 * Protected administrative volunteer update: Update status or notes.
 * PUT /api/content.php?resource=volunteers&id=:id
 */
export async function updateVolunteerStatus(
  id: number | string,
  status: VolunteerStatus,
  adminNotes?: string
): Promise<VolunteerRegistration> {
  const payload: Record<string, any> = { status };
  if (adminNotes !== undefined) {
    payload.admin_notes = adminNotes;
  }

  const response = await authFetch(`/content.php?resource=volunteers&id=${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to update volunteer status (HTTP ${response.status})`);
  }

  return mapVolunteerFromDb(data.data);
}

/**
 * Protected administrative volunteer deletion.
 * DELETE /api/content.php?resource=volunteers&id=:id
 */
export async function deleteVolunteer(id: number | string): Promise<{ success: boolean; message?: string }> {
  const response = await authFetch(`/content.php?resource=volunteers&id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || `Failed to delete volunteer (HTTP ${response.status})`);
  }

  return { success: true, message: data.message };
}
