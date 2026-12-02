import type { ContactInquiry, InquiryStatus, VolunteerRegistration, VolunteerStatus } from '../types/index.ts';
import { normalizeVolunteerStatus } from '../utils/volunteerStatus.ts';

export function mapInquiryFromDb(row: any): ContactInquiry {
  return {
    id: Number(row.id || 0),
    fullName: String(row.full_name || row.fullName || ''),
    contactDetail: String(row.contact_detail || row.contactDetail || ''),
    subject: String(row.subject || ''),
    message: String(row.message || ''),
    status: (row.status || 'new') as InquiryStatus,
    ipAddress: row.ip_address || row.ipAddress || undefined,
    adminNotes: row.admin_notes ?? null,
    repliedAt: row.replied_at ?? null,
    repliedBy: row.replied_by ? Number(row.replied_by) : null,
    createdAt: String(row.created_at || row.createdAt || ''),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export function mapVolunteerFromDb(row: any): VolunteerRegistration {
  let areas: string[] = [];
  if (Array.isArray(row.areas_of_interest)) {
    areas = row.areas_of_interest.map((a: any) => String(a).trim()).filter(Boolean);
  } else if (Array.isArray(row.areasOfInterest)) {
    areas = row.areasOfInterest.map((a: any) => String(a).trim()).filter(Boolean);
  } else if (typeof row.areas_of_interest === 'string') {
    areas = row.areas_of_interest.split(',').map((a: string) => a.trim()).filter(Boolean);
  } else if (typeof row.areasOfInterest === 'string') {
    areas = row.areasOfInterest.split(',').map((a: string) => a.trim()).filter(Boolean);
  }

  return {
    id: Number(row.id || 0),
    fullName: String(row.full_name || row.fullName || ''),
    email: row.email || null,
    phone: String(row.phone || ''),
    village: String(row.village || row.city_village || ''),
    taluka: String(row.taluka || ''),
    district: String(row.district || ''),
    occupation: row.occupation ?? null,
    ageBracket: row.age_bracket || row.ageBracket || null,
    gender: row.gender || null,
    areasOfInterest: areas,
    availability: row.availability || null,
    message: row.message || row.motivation || null,
    status: normalizeVolunteerStatus(row.status),
    adminNotes: row.admin_notes || row.adminNotes || null,
    createdAt: String(row.created_at || row.createdAt || ''),
    updatedAt: row.updated_at || row.updatedAt || undefined,
  };
}
