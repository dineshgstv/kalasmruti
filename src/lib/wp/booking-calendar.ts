import { decodeHtmlEntities, stripHtmlTags } from '@/lib/html/sanitize';

export interface WpbcTimeSlot {
  value: string;
  label: string;
  startSec: number;
  endSec: number;
}

export interface WpbcPageConfig {
  ajaxUrl: string;
  nonce: string;
  locale: string;
  resourceId: number;
  customForm: string;
  classicBookingContextToken: string;
  timeSlots: WpbcTimeSlot[];
}

export interface WpbcDayAvailability {
  available: boolean;
  dayStatus: string;
  bookedSlotValues: string[];
  bookedLabels: string[];
}

export interface WpbcBookingFields {
  slotValue: string;
  slotLabel: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  purpose: string;
}

export interface WpbcCreateResult {
  ok: boolean;
  bookingId?: string;
  message: string;
}

export const DEFAULT_WPBC_TIME_SLOTS: readonly WpbcTimeSlot[] = [
  { value: '09:00 - 14:00', label: '9:00 AM - 2:00 PM', startSec: 32400, endSec: 50400 },
  { value: '14:00 - 19:00', label: '2:00 PM - 7:00 PM', startSec: 50400, endSec: 68400 },
  { value: '19:00 - 00:00', label: '7:00 PM - 12:00 AM', startSec: 68400, endSec: 86400 },
];

/**
 * Parses `HH:MM - HH:MM` into start/end seconds since midnight.
 * Handles `00:00` as end-of-day (`86400`) when used as the end boundary.
 */
export function parseTimeRangeToSeconds(rangeStr: string): [number, number] | null {
  const match = rangeStr
    .trim()
    .match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*-\s*(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return null;
  const startH = Number(match[1]);
  const startM = Number(match[2]);
  const endH = Number(match[3]);
  const endM = Number(match[4]);
  const startSec = startH * 3600 + startM * 60;
  let endSec = endH * 3600 + endM * 60;
  if (endSec <= startSec && endH === 0 && endM === 0) {
    endSec = 86400;
  }
  return [startSec, endSec];
}

function escapeWpbcValue(raw: string): string {
  return raw
    .replace(/\^/g, '&#94;')
    .replace(/~/g, '&#126;')
    .replace(/"/g, '&#34;')
    .replace(/'/g, '&#39;');
}

/**
 * Converts `YYYY-MM-DD` to WPBC's `DD.MM.YYYY` format (`dates_ddmmyy_csv`).
 */
export function formatIsoDateToWpbc(isoDate: string): string | null {
  const match = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  return `${match[3]}.${match[2]}.${match[1]}`;
}

/**
 * Extracts WPBC nonce, context token, resource ID, and time slots from `/booking/` HTML.
 */
export function parseWpbcPageConfig(html: string, wpOrigin: string): WpbcPageConfig | null {
  const nonceMatch = html.match(
    /_wpbc\.set_secure_param\(\s*['"]nonce['"]\s*,\s*["']([^"']+)["']\s*\)/,
  );
  const tokenMatch = html.match(/['"]classic_booking_context_token['"]\s*[,:]\s*["']([^"']+)["']/);
  if (!nonceMatch?.[1] || !tokenMatch?.[1]) return null;

  const ajaxMatch = html.match(/wpbc_url_ajax\s*=\s*["']([^"']+)["']/);
  const ajaxUrl = ajaxMatch?.[1]
    ? decodeHtmlEntities(ajaxMatch[1]).replace(/\\\//g, '/')
    : `${wpOrigin.replace(/\/+$/, '')}/wp-admin/admin-ajax.php`;

  const localeMatch = html.match(
    /_wpbc\.set_secure_param\(\s*['"]locale['"]\s*,\s*["']([^"']+)["']\s*\)/,
  );
  const resourceMatch = html.match(/name=["']bk_type(\d+)["'][^>]*value=["'](\d+)["']/i);
  const resourceId = resourceMatch?.[2] ? Number(resourceMatch[2]) : 1;

  const selectMatch = html.match(
    /<select[^>]*name=["']rangetime\d+["'][^>]*>([\s\S]*?)<\/select>/i,
  );
  const parsedSlots: WpbcTimeSlot[] = [];
  if (selectMatch?.[1]) {
    for (const opt of selectMatch[1].matchAll(
      /<option[^>]*value=["']([^"']+)["'][^>]*>([\s\S]*?)<\/option>/gi,
    )) {
      const value = decodeHtmlEntities(opt[1] ?? '').trim();
      const label = stripHtmlTags(opt[2] ?? '') || value;
      const bounds = parseTimeRangeToSeconds(value);
      if (value && bounds) {
        parsedSlots.push({ value, label, startSec: bounds[0], endSec: bounds[1] });
      }
    }
  }

  return {
    ajaxUrl,
    nonce: nonceMatch[1],
    locale: localeMatch?.[1] ?? 'en_US',
    resourceId: Number.isFinite(resourceId) && resourceId > 0 ? resourceId : 1,
    customForm: 'standard',
    classicBookingContextToken: tokenMatch[1],
    timeSlots: parsedSlots.length > 0 ? parsedSlots : [...DEFAULT_WPBC_TIME_SLOTS],
  };
}

/**
 * Serializes booking form inputs into WPBC's `type^name^value~...` format.
 */
export function buildWpbcFormDataString(fields: WpbcBookingFields, resourceId: number = 1): string {
  const parts: Array<{
    type: string;
    name: string;
    cleanName: string;
    value: string;
    title: string;
  }> = [
    {
      type: 'selectbox-one',
      name: `rangetime${resourceId}`,
      cleanName: 'rangetime',
      value: fields.slotValue,
      title: fields.slotLabel,
    },
    {
      type: 'text',
      name: `name${resourceId}`,
      cleanName: 'name',
      value: fields.firstName,
      title: fields.firstName,
    },
    {
      type: 'text',
      name: `secondname${resourceId}`,
      cleanName: 'secondname',
      value: fields.lastName,
      title: fields.lastName,
    },
    {
      type: 'text',
      name: `phone${resourceId}`,
      cleanName: 'phone',
      value: fields.phone,
      title: fields.phone,
    },
    {
      type: 'email',
      name: `email${resourceId}`,
      cleanName: 'email',
      value: fields.email,
      title: fields.email,
    },
    {
      type: 'textarea',
      name: `details${resourceId}`,
      cleanName: 'details',
      value: fields.purpose,
      title: fields.purpose,
    },
  ];

  return parts
    .map((p) => {
      const escapedVal = escapeWpbcValue(p.value);
      return `${p.type}^${p.name}^${escapedVal}~${p.type}^${p.cleanName}_val${resourceId}^${p.title}`;
    })
    .join('~');
}

function intervalsOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  // WPBC offsets booked slot boundaries by 1-2s (e.g. 09:00:01 - 14:00:02)
  const overlap = Math.min(aEnd, bEnd) - Math.max(aStart, bStart);
  return overlap > 60;
}

/**
 * Normalizes `WPBC_AJX_CALENDAR_LOAD` response into per-date availability & booked slots.
 */
export function parseWpbcCalendarLoadResponse(
  rawJson: unknown,
  resourceId: number = 1,
  timeSlots: readonly WpbcTimeSlot[] = DEFAULT_WPBC_TIME_SLOTS,
): Record<string, WpbcDayAvailability> {
  const out: Record<string, WpbcDayAvailability> = {};
  if (!rawJson || typeof rawJson !== 'object') return out;

  const ajxData = (rawJson as { ajx_data?: unknown }).ajx_data;
  if (!ajxData || typeof ajxData !== 'object') return out;

  const dates = (ajxData as { dates?: unknown }).dates;
  if (!dates || typeof dates !== 'object') return out;

  const resKey = String(resourceId);

  for (const [isoDate, rawEntry] of Object.entries(dates as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate) || !rawEntry || typeof rawEntry !== 'object') continue;
    const entry = rawEntry as Record<string, unknown>;
    const dayAvailability = Number(entry.day_availability ?? 1);
    const statuses = entry.statuses as { day_status?: unknown } | undefined;
    const dayStatusList = Array.isArray(statuses?.day_status)
      ? (statuses.day_status as string[])
      : ['available'];
    const dayStatus = dayStatusList[0] ?? 'available';

    const resEntry = entry[resKey] as
      | {
          is_day_unavailable?: boolean;
          _day_status?: string;
          booked_time_slots?: {
            merged_seconds?: unknown;
            merged_readable?: unknown;
          };
        }
      | undefined;

    const isUnavailable =
      dayAvailability <= 0 ||
      Boolean(resEntry?.is_day_unavailable) ||
      dayStatus === 'unavailable' ||
      dayStatus === 'approved' ||
      dayStatus === 'pending';

    const bookedSeconds = Array.isArray(resEntry?.booked_time_slots?.merged_seconds)
      ? (resEntry.booked_time_slots.merged_seconds as unknown[])
      : [];
    const bookedLabels = Array.isArray(resEntry?.booked_time_slots?.merged_readable)
      ? (resEntry.booked_time_slots.merged_readable as unknown[]).filter(
          (v): v is string => typeof v === 'string',
        )
      : [];

    const bookedSlotValues: string[] = [];
    if (isUnavailable) {
      for (const slot of timeSlots) bookedSlotValues.push(slot.value);
    } else {
      for (const slot of timeSlots) {
        const hit = bookedSeconds.some((pair) => {
          if (!Array.isArray(pair) || pair.length < 2) return false;
          const bStart = Number(pair[0]);
          const bEnd = Number(pair[1]);
          return Number.isFinite(bStart) && Number.isFinite(bEnd)
            ? intervalsOverlap(slot.startSec, slot.endSec, bStart, bEnd)
            : false;
        });
        if (hit) bookedSlotValues.push(slot.value);
      }
    }

    const allSlotsBooked = timeSlots.length > 0 && bookedSlotValues.length >= timeSlots.length;
    out[isoDate] = {
      available: !isUnavailable && !allSlotsBooked,
      dayStatus: resEntry?._day_status ?? dayStatus,
      bookedSlotValues,
      bookedLabels,
    };
  }

  return out;
}

/**
 * Parses `WPBC_AJX_BOOKING__CREATE` JSON response from WordPress.
 */
export function parseWpbcCreateBookingResponse(rawJson: unknown): WpbcCreateResult {
  if (!rawJson || typeof rawJson !== 'object') {
    return { ok: false, message: 'Unexpected response from WordPress Booking Calendar.' };
  }

  const record = rawJson as {
    booking_id?: unknown;
    ajx_data?: {
      status?: unknown;
      ajx_after_action_message?: unknown;
    };
    ajx_confirmation?: {
      ty_message?: unknown;
      ty_message_booking_id?: unknown;
    };
  };

  if (record.ajx_data?.status === 'ok') {
    const rawMsg =
      typeof record.ajx_confirmation?.ty_message === 'string'
        ? record.ajx_confirmation.ty_message
        : '';
    const rawIdMsg =
      typeof record.ajx_confirmation?.ty_message_booking_id === 'string'
        ? record.ajx_confirmation.ty_message_booking_id
        : '';

    const message =
      stripHtmlTags(rawMsg) ||
      'Your booking request has been submitted and recorded in Kalasmruti Booking Calendar.';

    let bookingId =
      typeof record.booking_id === 'number' || typeof record.booking_id === 'string'
        ? String(record.booking_id).trim()
        : '';
    if (!bookingId && rawIdMsg) {
      const idMatch = stripHtmlTags(rawIdMsg).match(/(\d+)/);
      if (idMatch?.[1]) bookingId = idMatch[1];
    }

    return {
      ok: true,
      ...(bookingId ? { bookingId } : {}),
      message,
    };
  }

  const errMsg =
    typeof record.ajx_data?.ajx_after_action_message === 'string'
      ? stripHtmlTags(record.ajx_data.ajx_after_action_message)
      : '';

  return {
    ok: false,
    message: errMsg || 'Could not save booking in WordPress Booking Calendar.',
  };
}
