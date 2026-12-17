import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GET, POST } from '@/app/api/booking/route';
import { BookingCalendarForm } from '@/features/booking/BookingCalendarForm';
import {
  buildWpbcFormDataString,
  DEFAULT_WPBC_TIME_SLOTS,
  formatIsoDateToWpbc,
  parseWpbcCalendarLoadResponse,
  parseWpbcCreateBookingResponse,
  parseWpbcPageConfig,
} from '@/lib/wp/booking-calendar';

const SAMPLE_WPBC_HTML = `
<html>
  <body>
    <form id="booking_form1">
      <select name="rangetime1">
        <option value="09:00 - 14:00">9:00 AM - 14:00 PM</option>
        <option value="14:00 - 19:00">14:00 PM - 19:00 PM</option>
        <option value="19:00 - 00:00">19:00 PM - 12:00 AM</option>
      </select>
      <input id="bk_type1" name="bk_type1" type="hidden" value="1" />
    </form>
    <script>
      var wpbc_url_ajax = "https:\\/\\/kalasmruti.com\\/wp-admin\\/admin-ajax.php";
      _wpbc.booking__set_param_value( 1 , 'classic_booking_context_token' , "tok123.sig" );
      _wpbc.set_secure_param('nonce', "nonce456");
      _wpbc.set_secure_param('locale', "en_US");
    </script>
  </body>
</html>
`;

const SAMPLE_CALENDAR_LOAD_RESPONSE = {
  ajx_data: {
    dates: {
      '2026-12-20': {
        day_availability: 1,
        statuses: { day_status: ['time_slots_booking'] },
        '1': {
          is_day_unavailable: false,
          _day_status: 'time_slots_booking',
          booked_time_slots: {
            merged_seconds: [[32401, 50402]],
            merged_readable: ['9:00 am - 2:00 pm'],
          },
        },
      },
      '2026-12-21': {
        day_availability: 0,
        statuses: { day_status: ['unavailable'] },
        '1': {
          is_day_unavailable: true,
          _day_status: 'unavailable',
          booked_time_slots: { merged_seconds: [], merged_readable: [] },
        },
      },
    },
  },
};

describe('WordPress Booking Calendar (WPBC) helpers', () => {
  it('parses WPBC page config, date format, and serialized formdata', () => {
    const config = parseWpbcPageConfig(SAMPLE_WPBC_HTML, 'https://kalasmruti.com');
    expect(config).not.toBeNull();
    expect(config?.ajaxUrl).toBe('https://kalasmruti.com/wp-admin/admin-ajax.php');
    expect(config?.nonce).toBe('nonce456');
    expect(config?.classicBookingContextToken).toBe('tok123.sig');
    expect(config?.resourceId).toBe(1);
    expect(config?.timeSlots).toHaveLength(3);

    expect(formatIsoDateToWpbc('2026-12-20')).toBe('20.12.2026');
    expect(
      buildWpbcFormDataString({
        slotValue: '14:00 - 19:00',
        slotLabel: '2:00 PM - 7:00 PM',
        firstName: 'Asha',
        lastName: 'Patel',
        phone: '9876543210',
        email: 'asha@example.com',
        purpose: 'Dance rehearsal',
      }),
    ).toContain(
      'selectbox-one^rangetime1^14:00 - 19:00~selectbox-one^rangetime_val1^2:00 PM - 7:00 PM',
    );
  });

  it('parses partial slot bookings and unavailable dates from WPBC_AJX_CALENDAR_LOAD', () => {
    const parsed = parseWpbcCalendarLoadResponse(
      SAMPLE_CALENDAR_LOAD_RESPONSE,
      1,
      DEFAULT_WPBC_TIME_SLOTS,
    );
    expect(parsed['2026-12-20']).toEqual({
      available: true,
      dayStatus: 'time_slots_booking',
      bookedSlotValues: ['09:00 - 14:00'],
      bookedLabels: ['9:00 am - 2:00 pm'],
    });
    expect(parsed['2026-12-21']?.available).toBe(false);
  });

  it('parses WPBC_AJX_BOOKING__CREATE success and error responses', () => {
    expect(
      parseWpbcCreateBookingResponse({
        booking_id: 36,
        ajx_data: { status: 'ok' },
        ajx_confirmation: {
          ty_message: '<p>Your booking is received!</p>',
          ty_message_booking_id: 'Booking #36',
        },
      }),
    ).toEqual({
      ok: true,
      bookingId: '36',
      message: 'Your booking is received!',
    });

    expect(
      parseWpbcCreateBookingResponse({
        ajx_data: {
          status: 'error',
          ajx_after_action_message: 'These dates are already booked.',
        },
      }),
    ).toEqual({
      ok: false,
      message: 'These dates are already booked.',
    });
  });
});

describe('/api/booking WPBC proxy', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('GET returns live WPBC calendar availability', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(SAMPLE_WPBC_HTML, { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(SAMPLE_CALENDAR_LOAD_RESPONSE), { status: 200 }),
      );

    const res = await GET();
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      dates: Record<string, { bookedSlotValues: string[] }>;
    };
    expect(json.ok).toBe(true);
    expect(json.dates['2026-12-20']?.bookedSlotValues).toEqual(['09:00 - 14:00']);
  });

  it('POST submits booking to WPBC_AJX_BOOKING__CREATE', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(SAMPLE_WPBC_HTML, { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            booking_id: 42,
            ajx_data: { status: 'ok' },
            ajx_confirmation: { ty_message: 'Booking saved!' },
          }),
          { status: 200 },
        ),
      );

    const req = new NextRequest('http://localhost:3000/api/booking', {
      method: 'POST',
      body: JSON.stringify({
        date: '2026-12-20',
        slot: '14:00 - 19:00',
        firstName: 'Asha',
        lastName: 'Patel',
        phone: '9876543210',
        email: 'asha@example.com',
        purpose: 'Stage performance',
      }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      bookingId: '42',
      reference: 'WPBC-42',
      message: 'Booking saved!',
    });

    const postCall = fetchMock.mock.calls[1];
    expect(postCall?.[0]).toBe('https://kalasmruti.com/wp-admin/admin-ajax.php');
    const params = new URLSearchParams(postCall?.[1]?.body as string);
    expect(params.get('action')).toBe('WPBC_AJX_BOOKING__CREATE');
    expect(params.get('nonce')).toBe('nonce456');
    expect(params.get('calendar_request_params[dates_ddmmyy_csv]')).toBe('20.12.2026');
    expect(params.get('calendar_request_params[formdata]')).toContain('text^name1^Asha');
  });
});

describe('BookingCalendarForm component', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows booked slots from live availability and submits booking', async () => {
    const today = new Date();
    const futureDate = new Date(
      today.getFullYear(),
      today.getMonth(),
      Math.min(28, today.getDate() + 2),
    );
    if (futureDate.getMonth() !== today.getMonth()) {
      futureDate.setTime(today.getTime());
    }
    const isoFuture = `${futureDate.getFullYear()}-${String(futureDate.getMonth() + 1).padStart(2, '0')}-${String(futureDate.getDate()).padStart(2, '0')}`;

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ok: true,
            timeSlots: DEFAULT_WPBC_TIME_SLOTS,
            dates: {
              [isoFuture]: {
                available: true,
                dayStatus: 'time_slots_booking',
                bookedSlotValues: ['09:00 - 14:00'],
                bookedLabels: ['9:00 am - 2:00 pm'],
              },
            },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ok: true,
            bookingId: '99',
            reference: 'WPBC-99',
            message: 'Booking saved in WordPress!',
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true, timeSlots: DEFAULT_WPBC_TIME_SLOTS, dates: {} }), {
          status: 200,
        }),
      );

    render(<BookingCalendarForm />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: isoFuture })).toBeEnabled();
    });

    fireEvent.click(screen.getByRole('button', { name: isoFuture }));
    expect(screen.getByRole('button', { name: /9:00 AM - 2:00 PM \(Booked\)/i })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.change(screen.getByLabelText(/First Name/i), { target: { value: 'Asha' } });
    fireEvent.change(screen.getByLabelText(/Last Name/i), { target: { value: 'Patel' } });
    fireEvent.change(screen.getByLabelText(/Phone/i), { target: { value: '9876543210' } });
    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'asha@example.com' } });

    fireEvent.click(screen.getByRole('button', { name: 'Book Now' }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        'Booking saved in WordPress! Reference: WPBC-99',
      );
    });
  });
});
