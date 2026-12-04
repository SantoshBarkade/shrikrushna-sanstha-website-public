import React from 'react';
import { CategoryKey, EventStatus } from '../../types';
import { CATEGORIES } from '../shared/categories';
import { getCategoryLabel } from '../../utils/i18n';
import { BilingualTextField, EnglishOptionalHelp } from '../shared/BilingualTextField';
import { getEventPhase } from '../../utils/eventPhase';
import { InlineFieldError } from '../shared/InlineFieldError';
import { FieldErrorMap } from '../../utils/adminValidation';

interface EventsBasicFieldsProps {
  lang: 'mr' | 'en';
  fieldErrors?: FieldErrorMap<'title' | 'venue' | 'summary' | 'startDate' | 'endDate'>;
  eventTitle: string;
  setEventTitle: (val: string) => void;
  eventTitleEn: string;
  setEventTitleEn: (val: string) => void;
  eventCategory: CategoryKey;
  setEventCategory: (val: CategoryKey) => void;
  eventStatus: EventStatus;
  setEventStatus: (val: EventStatus) => void;
  eventStartDate: string;
  setEventStartDate: (val: string) => void;
  eventEndDate: string;
  setEventEndDate: (val: string) => void;
  eventTime: string;
  setEventTime: (val: string) => void;
  eventDateTextMr: string;
  setEventDateTextMr: (val: string) => void;
  eventDateTextEn: string;
  setEventDateTextEn: (val: string) => void;
  eventVenue: string;
  setEventVenue: (val: string) => void;
  eventVenueEn: string;
  setEventVenueEn: (val: string) => void;
  eventSummary: string;
  setEventSummary: (val: string) => void;
  eventSummaryEn: string;
  setEventSummaryEn: (val: string) => void;
  eventDescription: string;
  setEventDescription: (val: string) => void;
  eventDescriptionEn: string;
  setEventDescriptionEn: (val: string) => void;
}

export const EventsBasicFields: React.FC<EventsBasicFieldsProps> = ({
  lang,
  fieldErrors,
  eventTitle,
  setEventTitle,
  eventTitleEn,
  setEventTitleEn,
  eventCategory,
  setEventCategory,
  eventStatus,
  setEventStatus,
  eventStartDate,
  setEventStartDate,
  eventEndDate,
  setEventEndDate,
  eventTime,
  setEventTime,
  eventDateTextMr,
  setEventDateTextMr,
  eventDateTextEn,
  setEventDateTextEn,
  eventVenue,
  setEventVenue,
  eventVenueEn,
  setEventVenueEn,
  eventSummary,
  setEventSummary,
  eventSummaryEn,
  setEventSummaryEn,
  eventDescription,
  setEventDescription,
  eventDescriptionEn,
  setEventDescriptionEn,
}) => {
  return (
    <>
      {/* Bilingual Title Fields */}
      <BilingualTextField
        labelMr={lang === 'mr' ? 'कार्यक्रमाचे नाव (मराठी) *' : 'Event Title (Marathi) *'}
        labelEn={lang === 'mr' ? 'कार्यक्रमाचे नाव (इंग्रजी / English)' : 'Event Title (English)'}
        valueMr={eventTitle}
        onChangeMr={setEventTitle}
        valueEn={eventTitleEn}
        onChangeEn={setEventTitleEn}
        placeholderMr="उदा. वार्षिक शेतकरी मेळावा व कृषी तंत्रज्ञान कार्यशाळा"
        placeholderEn="e.g. Annual Farmers Meet & Agri-Tech Workshop"
        errorMr={fieldErrors?.title}
        requiredMr
      />

      {/* Category, Status, Dates */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-bold text-[#244A3A] mb-1">
            {lang === 'mr' ? 'विभाग (Category)' : 'Category'}
          </label>
          <select
            value={eventCategory}
            onChange={(e) => setEventCategory(e.target.value as CategoryKey)}
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {getCategoryLabel(cat, lang)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col justify-between py-1">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={eventStatus === 'cancelled'}
              onChange={(e) => setEventStatus(e.target.checked ? 'cancelled' : 'upcoming')}
              className="w-4 h-4 text-red-600 rounded border-[#D8CEBE] focus:ring-red-500"
            />
            <span className="text-xs font-bold text-red-700">
              {lang === 'mr' ? 'रद्द झाला / Cancelled' : 'Cancelled'}
            </span>
          </label>
          <div className="text-xs text-[#55635B] pt-2">
            <span className="font-medium">
              {lang === 'mr' ? 'सध्याची स्थिती / Current status: ' : 'Current status: '}
            </span>
            <span className="font-bold text-[#244A3A]">
              {(() => {
                const phase = getEventPhase({
                  startDate: eventStartDate,
                  endDate: eventEndDate,
                  status: eventStatus,
                });
                const labels: Record<string, string> = {
                  upcoming: lang === 'mr' ? 'आगामी / Upcoming' : 'Upcoming',
                  ongoing: lang === 'mr' ? 'सुरू असलेले / Ongoing' : 'Ongoing',
                  completed: lang === 'mr' ? 'संपन्न / Completed' : 'Completed',
                  cancelled: lang === 'mr' ? 'रद्द / Cancelled' : 'Cancelled',
                };
                return labels[phase] || phase;
              })()}
            </span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#244A3A] mb-1">
            {lang === 'mr' ? 'सुरू तारीख (Start Date) *' : 'Start Date (YYYY-MM-DD) *'}
          </label>
          <input
            type="date"
            required
            value={eventStartDate}
            aria-invalid={Boolean(fieldErrors?.startDate)}
            onChange={(e) => setEventStartDate(e.target.value)}
            className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl focus:outline-none ${
              fieldErrors?.startDate ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
            }`}
          />
          <InlineFieldError message={fieldErrors?.startDate} />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#244A3A] mb-1">
            {lang === 'mr' ? 'समाप्ती तारीख (End Date)' : 'End Date (YYYY-MM-DD)'}
          </label>
          <input
            type="date"
            value={eventEndDate}
            aria-invalid={Boolean(fieldErrors?.endDate)}
            onChange={(e) => setEventEndDate(e.target.value)}
            className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border rounded-xl focus:outline-none ${
              fieldErrors?.endDate ? 'border-[#C84B31] focus:border-[#8F3426]' : 'border-[#D8CEBE] focus:border-[#244A3A]'
            }`}
          />
          <InlineFieldError message={fieldErrors?.endDate} />
        </div>
      </div>

      {/* Time & Custom Date Texts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold text-[#244A3A] mb-1">
            {lang === 'mr' ? 'कार्यक्रमाची वेळ (Event Time)' : 'Event Time'}
          </label>
          <input
            type="text"
            value={eventTime}
            onChange={(e) => setEventTime(e.target.value)}
            placeholder="उदा. सकाळी १०:०० ते दुपारी ०२:००"
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:outline-none focus:border-[#244A3A]"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#244A3A] mb-1">
            {lang === 'mr' ? 'तारीख मजकूर (मराठी)' : 'Date Text (Marathi)'}
          </label>
          <input
            type="text"
            value={eventDateTextMr}
            onChange={(e) => setEventDateTextMr(e.target.value)}
            placeholder="उदा. १५ व १६ एप्रिल २०२५"
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:outline-none focus:border-[#244A3A]"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#244A3A] mb-1">
            {lang === 'mr' ? 'तारीख मजकूर (English)' : 'Date Text (English)'}
          </label>
          <input
            type="text"
            value={eventDateTextEn}
            onChange={(e) => setEventDateTextEn(e.target.value)}
            placeholder="e.g. 15 & 16 April 2025"
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CEBE] rounded-xl focus:outline-none focus:border-[#244A3A]"
          />
          <EnglishOptionalHelp />
        </div>
      </div>

      {/* Venue Bilingual */}
      <BilingualTextField
        labelMr={lang === 'mr' ? 'स्थळ / ठिकाण (मराठी) *' : 'Venue (Marathi) *'}
        labelEn={lang === 'mr' ? 'स्थळ / ठिकाण (English)' : 'Venue (English)'}
        valueMr={eventVenue}
        onChangeMr={setEventVenue}
        valueEn={eventVenueEn}
        onChangeEn={setEventVenueEn}
        placeholderMr="उदा. नादरपूर, ता. कन्नड, जि. छत्रपती संभाजीनगर"
        placeholderEn="e.g. Nadarpur, Tahsil Kannad, Dist. Chhatrapati Sambhajinagar"
        errorMr={fieldErrors?.venue}
        requiredMr
      />

      {/* Summary Bilingual */}
      <BilingualTextField
        labelMr={lang === 'mr' ? 'संक्षिप्त सारांश (मराठी) *' : 'Summary (Marathi) *'}
        labelEn={lang === 'mr' ? 'संक्षिप्त सारांश (इंग्रजी / English)' : 'Summary (English)'}
        valueMr={eventSummary}
        onChangeMr={setEventSummary}
        valueEn={eventSummaryEn}
        onChangeEn={setEventSummaryEn}
        placeholderMr="कार्यक्रमाचा मुख्य हेतू व ठळक वैशिष्ट्ये..."
        placeholderEn="Brief summary and key highlights..."
        errorMr={fieldErrors?.summary}
        requiredMr
        multiline
        rows={2}
      />

      {/* Description Bilingual */}
      <BilingualTextField
        labelMr={lang === 'mr' ? 'सविस्तर माहिती (मराठी)' : 'Detailed Description (Marathi)'}
        labelEn={lang === 'mr' ? 'सविस्तर माहिती (इंग्रजी / English)' : 'Detailed Description (English)'}
        valueMr={eventDescription}
        onChangeMr={setEventDescription}
        valueEn={eventDescriptionEn}
        onChangeEn={setEventDescriptionEn}
        placeholderMr="कार्यक्रमाचे सविस्तर वर्णन, प्रमुख पाहुणे, उपस्थिती व रूपरेषा..."
        placeholderEn="Detailed overview, guests, itinerary, and agenda..."
        multiline
        rows={3}
      />
    </>
  );
};
