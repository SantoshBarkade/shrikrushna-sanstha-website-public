import React from 'react';
import { SchemesDocsChecklist } from './SchemesDocsChecklist';
import { BilingualTextField } from '../shared/BilingualTextField';

interface SchemesBilingualContentProps {
  lang: 'mr' | 'en';
  summaryError?: string | null;
  schemeSummary: string;
  setSchemeSummary: (val: string) => void;
  schemeSummaryEn: string;
  setSchemeSummaryEn: (val: string) => void;
  schemeEligibility: string;
  setSchemeEligibility: (val: string) => void;
  schemeEligibilityEn: string;
  setSchemeEligibilityEn: (val: string) => void;
  schemeBenefits: string;
  setSchemeBenefits: (val: string) => void;
  schemeBenefitsEn: string;
  setSchemeBenefitsEn: (val: string) => void;
  schemeDocs: string;
  setSchemeDocs: (val: string) => void;
  schemeDocsEn: string;
  setSchemeDocsEn: (val: string) => void;
}

export const SchemesBilingualContent: React.FC<SchemesBilingualContentProps> = ({
  lang,
  summaryError,
  schemeSummary,
  setSchemeSummary,
  schemeSummaryEn,
  setSchemeSummaryEn,
  schemeEligibility,
  setSchemeEligibility,
  schemeEligibilityEn,
  setSchemeEligibilityEn,
  schemeBenefits,
  setSchemeBenefits,
  schemeBenefitsEn,
  setSchemeBenefitsEn,
  schemeDocs,
  setSchemeDocs,
  schemeDocsEn,
  setSchemeDocsEn,
}) => {
  return (
    <>
      {/* Bilingual Summary */}
      <BilingualTextField
        labelMr={lang === 'mr' ? 'संक्षिप्त माहिती (मराठी) *' : 'Summary (Marathi) *'}
        labelEn={lang === 'mr' ? 'संक्षिप्त माहिती (इंग्रजी)' : 'Summary (English)'}
        valueMr={schemeSummary}
        onChangeMr={setSchemeSummary}
        valueEn={schemeSummaryEn}
        onChangeEn={setSchemeSummaryEn}
        placeholderMr="योजनेची संक्षिप्त माहिती..."
        placeholderEn="Summary in English..."
        errorMr={summaryError}
        requiredMr
        multiline
        rows={2}
      />

      {/* Bilingual Eligibility */}
      <BilingualTextField
        labelMr={lang === 'mr' ? 'पात्रता अटी (मराठी)' : 'Eligibility Criteria (Marathi)'}
        labelEn={lang === 'mr' ? 'पात्रता अटी (इंग्रजी)' : 'Eligibility Criteria (English)'}
        valueMr={schemeEligibility}
        onChangeMr={setSchemeEligibility}
        valueEn={schemeEligibilityEn}
        onChangeEn={setSchemeEligibilityEn}
        placeholderMr="उदा. वार्षिक उत्पन्न मर्यादा, वयोमर्यादा..."
        placeholderEn="Eligibility criteria in English..."
        multiline
        rows={2}
      />

      {/* Bilingual Benefits */}
      <BilingualTextField
        labelMr={lang === 'mr' ? 'मिळणारे लाभ (मराठी)' : 'Benefits (Marathi)'}
        labelEn={lang === 'mr' ? 'मिळणारे लाभ (इंग्रजी)' : 'Benefits (English)'}
        valueMr={schemeBenefits}
        onChangeMr={setSchemeBenefits}
        valueEn={schemeBenefitsEn}
        onChangeEn={setSchemeBenefitsEn}
        placeholderMr="उदा. दरमहा आर्थिक सहाय्य..."
        placeholderEn="Benefits in English..."
        multiline
        rows={2}
      />

      {/* Bilingual Documents Required */}
      <BilingualTextField
        labelMr={lang === 'mr' ? 'आवश्यक कागदपत्रे (मराठी)' : 'Required Documents (Marathi)'}
        labelEn={lang === 'mr' ? 'आवश्यक कागदपत्रे (इंग्रजी)' : 'Required Documents (English)'}
        valueMr={schemeDocs}
        onChangeMr={setSchemeDocs}
        valueEn={schemeDocsEn}
        onChangeEn={setSchemeDocsEn}
        placeholderMr="उदा. आधार कार्ड, रेशन कार्ड, उत्पन्नाचा दाखला..."
        placeholderEn="Required documents in English..."
        multiline
        rows={2}
      />

      {/* ADM-17: Structured Quick-Add Document Pills */}
      <SchemesDocsChecklist
        lang={lang}
        schemeDocs={schemeDocs}
        setSchemeDocs={setSchemeDocs}
        schemeDocsEn={schemeDocsEn}
        setSchemeDocsEn={setSchemeDocsEn}
      />
    </>
  );
};
