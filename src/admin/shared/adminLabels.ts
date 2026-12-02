export type AdminLang = 'mr' | 'en';

export const ADMIN_LABELS = {
  save: { mr: 'जतन करा', en: 'Save' },
  saving: { mr: 'जतन होत आहे…', en: 'Saving…' },
  cancel: { mr: 'रद्द करा', en: 'Cancel' },
  edit: { mr: 'संपादित करा', en: 'Edit' },
  delete: { mr: 'हटवा', en: 'Delete' },
  close: { mr: 'बंद करा', en: 'Close' },
  search: { mr: 'शोधा', en: 'Search' },
  published: { mr: 'प्रकाशित', en: 'Published' },
  hidden: { mr: 'लपवलेले', en: 'Hidden' },
  publish: { mr: 'प्रकाशित करा', en: 'Publish' },
  hide: { mr: 'लपवा', en: 'Hide' },
  all: { mr: 'सर्व', en: 'All' },
  continue: { mr: 'पुढे जा', en: 'Continue' },
} as const;

export type AdminLabelKey = keyof typeof ADMIN_LABELS;

export function getAdminLabel(key: AdminLabelKey, lang: AdminLang): string {
  return ADMIN_LABELS[key][lang];
}
