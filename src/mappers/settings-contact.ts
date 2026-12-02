import type { ContactInfo } from '../types/index.ts';

export interface DbContactInfoRow {
  id?: number | string;
  phone?: string | null;
  email?: string | null;
  address_mr?: string | null;
  address_en?: string | null;
  taluka_mr?: string | null;
  taluka_en?: string | null;
  district_mr?: string | null;
  district_en?: string | null;
  visiting_hours_mr?: string | null;
  visiting_hours_en?: string | null;
  reg_no_mr?: string | null;
  reg_no_en?: string | null;
  secretary_name_mr?: string | null;
  secretary_name_en?: string | null;
  map_embed_url?: string | null;
  legal_80g_no?: string | null;
  legal_12a_no?: string | null;
  darpan_id?: string | null;
}

export function mapContactInfoFromDb(row?: DbContactInfoRow | null): ContactInfo {
  if (!row) {
    return {
      phone: '+91 9923512482, +91 8888684966',
      phoneEn: '+91 9923512482, +91 8888684966',
      email: 'shrikrushnasanstha.nadarpur@gmail.com',
      address:
        'श्रीकृष्ण सांस्कृतिक व ग्रामीण विकास संस्था, मु. पो. नादरपूर, तहसील कन्नड, जिल्हा छत्रपती संभाजीनगर, महाराष्ट्र',
      addressEn:
        'Shrikrushna Sanskrutik and Gramin Vikas Sanstha, At Post Nadarpur, Tahsil Kannad, District Chhatrapati Sambhajinagar, Maharashtra',
      taluka: 'कन्नड (नादरपूर)',
      talukaEn: 'Kannad (Nadarpur)',
      district: 'छत्रपती संभाजीनगर',
      districtEn: 'Chhatrapati Sambhajinagar',
      state: 'महाराष्ट्र',
      stateEn: 'Maharashtra',
      visitingHours: 'सोमवार ते शनिवार: सकाळी १०:०० ते सायंकाळी ०६:००',
      visitingHoursEn: 'Monday to Saturday: 10:00 AM to 06:00 PM',
      regNoMr: 'रजि. नं.: एक १४६६८ (औ)',
      regNoEn: 'Reg. No.: Ek 14668 (A)',
      secretaryNameMr: 'श्रीमती सविता दिलीप निकम',
      secretaryNameEn: 'Smt. Savita Dilip Nikam',
      mapEmbedUrl: '',
      legal80gNo: '',
      legal12aNo: '',
      darpanId: '',
      isVerifiedPlaceholder: true,
    };
  }

  return {
    phone: row.phone || '',
    phoneEn: row.phone || '',
    email: row.email || '',
    address: row.address_mr || '',
    addressEn: row.address_en || undefined,
    taluka: row.taluka_mr || '',
    talukaEn: row.taluka_en || undefined,
    district: row.district_mr || '',
    districtEn: row.district_en || undefined,
    state: 'महाराष्ट्र',
    stateEn: 'Maharashtra',
    visitingHours: row.visiting_hours_mr || '',
    visitingHoursEn: row.visiting_hours_en || undefined,
    regNoMr: row.reg_no_mr || undefined,
    regNoEn: row.reg_no_en || undefined,
    secretaryNameMr: row.secretary_name_mr || undefined,
    secretaryNameEn: row.secretary_name_en || undefined,
    mapEmbedUrl: row.map_embed_url || undefined,
    legal80gNo: row.legal_80g_no || undefined,
    legal12aNo: row.legal_12a_no || undefined,
    darpanId: row.darpan_id || undefined,
    isVerifiedPlaceholder: true,
  };
}
