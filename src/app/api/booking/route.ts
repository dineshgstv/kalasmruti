import { NextResponse, type NextRequest } from 'next/server';

import {
  buildWpbcFormDataString,
  DEFAULT_WPBC_TIME_SLOTS,
  formatIsoDateToWpbc,
  parseWpbcCalendarLoadResponse,
  parseWpbcCreateBookingResponse,
  parseWpbcPageConfig,
} from '@/lib/wp/booking-calendar';
import { getWpOrigin, wpFetchHtml } from '@/lib/wp/client';

interface BookingPayload {
  date?: string;
  slot?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  purpose?: string;
}

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' } as const;
const WPBC_TIMEOUT_MS = 8000;

async function postWpbcAjax(
  ajaxUrl: string,
  wpOrigin: string,
  params: URLSearchParams,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WPBC_TIMEOUT_MS);
  try {
    const response = await fetch(ajaxUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        Accept: 'application/json, text/javascript, */*; q=0.01',
        Referer: `${wpOrigin}/booking/`,
      },
      body: params.toString(),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) return null;
    return (await response.json()) as unknown;
  } catch {
    clearTimeout(timer);
    return null;
  }
}

export async function GET() {
  const wpOrigin = getWpOrigin();
  const html = await wpFetchHtml('/booking/');
  const config = html ? parseWpbcPageConfig(html, wpOrigin) : null;

  if (!config) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Unable to load booking availability from WordPress.',
        timeSlots: DEFAULT_WPBC_TIME_SLOTS,
        dates: {},
      },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }

  const params = new URLSearchParams({
    action: 'WPBC_AJX_CALENDAR_LOAD',
    wpbc_ajx_user_id: '0',
    nonce: config.nonce,
    wpbc_ajx_locale: config.locale,
    'calendar_request_params[resource_id]': String(config.resourceId),
    'calendar_request_params[booking_hash]': '',
    'calendar_request_params[request_uri]': '/booking/',
    'calendar_request_params[custom_form]': config.customForm,
    'calendar_request_params[aggregate_resource_id_str]': '',
    'calendar_request_params[aggregate_type]': 'all',
    'calendar_request_params[skip_general_availability]': '0',
    'calendar_request_params[classic_booking_context_token]': config.classicBookingContextToken,
  });

  const rawJson = await postWpbcAjax(config.ajaxUrl, wpOrigin, params);
  if (!rawJson) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Unable to load calendar availability from WordPress.',
        timeSlots: config.timeSlots,
        dates: {},
      },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }

  const dates = parseWpbcCalendarLoadResponse(rawJson, config.resourceId, config.timeSlots);

  return NextResponse.json(
    {
      ok: true,
      resourceId: config.resourceId,
      timeSlots: config.timeSlots,
      dates,
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}

export async function POST(request: NextRequest) {
  let body: BookingPayload;
  try {
    body = (await request.json()) as BookingPayload;
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const date = body.date?.trim() ?? '';
  const slot = body.slot?.trim() ?? '';
  const firstName = body.firstName?.trim() ?? '';
  const lastName = body.lastName?.trim() ?? '';
  const phone = body.phone?.trim() ?? '';
  const email = body.email?.trim() ?? '';
  const purpose = body.purpose?.trim() ?? '';

  if (!date || !slot || !firstName || !lastName || !phone || !email) {
    return NextResponse.json(
      { error: 'Please select a date, time slot, and fill all required fields.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const wpbcDate = formatIsoDateToWpbc(date);
  if (!wpbcDate) {
    return NextResponse.json(
      { error: 'Please select a valid booking date.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: 'Please enter a valid email address.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const wpOrigin = getWpOrigin();
  const html = await wpFetchHtml('/booking/');
  const config = html ? parseWpbcPageConfig(html, wpOrigin) : null;

  if (!config) {
    return NextResponse.json(
      { error: 'Unable to connect to WordPress Booking Calendar. Please try again shortly.' },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }

  const matchedSlot = config.timeSlots.find((s) => s.value === slot || s.label === slot);
  const slotValue = matchedSlot?.value ?? slot;
  const slotLabel = matchedSlot?.label ?? slot;

  const formdata = buildWpbcFormDataString(
    {
      slotValue,
      slotLabel,
      firstName,
      lastName,
      phone,
      email,
      purpose,
    },
    config.resourceId,
  );

  const params = new URLSearchParams({
    action: 'WPBC_AJX_BOOKING__CREATE',
    wpbc_ajx_user_id: '0',
    nonce: config.nonce,
    wpbc_ajx_locale: config.locale,
    'calendar_request_params[resource_id]': String(config.resourceId),
    'calendar_request_params[dates_ddmmyy_csv]': wpbcDate,
    'calendar_request_params[formdata]': formdata,
    'calendar_request_params[booking_hash]': '',
    'calendar_request_params[custom_form]': config.customForm,
    'calendar_request_params[aggregate_resource_id_arr]': '',
    'calendar_request_params[is_emails_send]': '1',
    'calendar_request_params[active_locale]': config.locale,
    'calendar_request_params[form_status]': 'published',
    'calendar_request_params[allow_past]': '0',
    'calendar_request_params[classic_booking_context_token]': config.classicBookingContextToken,
    'calendar_request_params[wpbc_admin_booking_nonce]': '',
  });

  const rawJson = await postWpbcAjax(config.ajaxUrl, wpOrigin, params);
  if (!rawJson) {
    return NextResponse.json(
      { error: 'Unable to reach WordPress Booking Calendar. Please try again shortly.' },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }

  const result = parseWpbcCreateBookingResponse(rawJson);
  if (!result.ok) {
    return NextResponse.json({ error: result.message }, { status: 400, headers: NO_STORE_HEADERS });
  }

  return NextResponse.json(
    {
      ok: true,
      bookingId: result.bookingId,
      reference: result.bookingId ? `WPBC-${result.bookingId}` : `KS-${date.replace(/-/g, '')}`,
      message: result.message,
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
