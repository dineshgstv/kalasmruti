import { NextResponse, type NextRequest } from 'next/server';

import { getWpOrigin, wpFetchHtml } from '@/lib/wp/client';
import {
  CONTACT_GRAVITY_FORM_ID,
  DEFAULT_CONTACT_GRAVITY_FORM,
  parseGravityForm,
  parseGravityFormSubmissionResult,
} from '@/lib/wp/gravity-forms';

interface ContactPayload {
  input_4?: string;
  input_9?: string;
  input_1?: string;
  input_12?: string;
  input_6?: string;
  input_13?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  address?: string;
  message?: string;
  honeypot?: string;
}

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' } as const;
const SUBMIT_TIMEOUT_MS = 8000;

export async function POST(request: NextRequest) {
  let body: ContactPayload;
  try {
    body = (await request.json()) as ContactPayload;
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const honeypot = (body.input_13 ?? body.honeypot ?? '').trim();
  // WordPress Gravity Form 9 honeypot protection
  if (honeypot) {
    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE_HEADERS });
  }

  const firstName = (body.input_4 ?? body.firstName ?? '').trim();
  const lastName = (body.input_9 ?? body.lastName ?? '').trim();
  const email = (body.input_1 ?? body.email ?? '').trim();
  const phone = (body.input_12 ?? body.phone ?? '').trim();
  const comments = (body.input_6 ?? body.message ?? body.address ?? '').trim();

  const localErrors: Record<string, string> = {};
  if (!firstName) localErrors.input_4 = 'First Name is required.';
  if (!email) localErrors.input_1 = 'Email Address is required.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    localErrors.input_1 = 'Please enter a valid email address.';
  }
  if (!phone) localErrors.input_12 = 'Phone is required.';

  if (Object.keys(localErrors).length > 0) {
    return NextResponse.json(
      {
        error:
          localErrors.input_1 && firstName && phone
            ? localErrors.input_1
            : 'First Name, Email Address, and Phone are required.',
        fieldErrors: localErrors,
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const wpOrigin = getWpOrigin();
  const liveHtml = await wpFetchHtml('/contact-us/');
  const liveForm = liveHtml ? parseGravityForm(liveHtml, CONTACT_GRAVITY_FORM_ID) : null;
  const hiddenFields = liveForm?.hiddenFields ?? DEFAULT_CONTACT_GRAVITY_FORM.hiddenFields;

  const formData = new FormData();
  for (const [key, value] of Object.entries(hiddenFields)) {
    formData.set(key, value);
  }
  formData.set('is_submit_9', '1');
  formData.set('gform_submit', CONTACT_GRAVITY_FORM_ID);
  formData.set('gform_target_page_number_9', hiddenFields.gform_target_page_number_9 ?? '0');
  formData.set('gform_source_page_number_9', hiddenFields.gform_source_page_number_9 ?? '1');
  formData.set('input_4', firstName);
  formData.set('input_9', lastName);
  formData.set('input_1', email);
  formData.set('input_12', phone);
  formData.set('input_6', comments);
  formData.set('input_13', '');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SUBMIT_TIMEOUT_MS);

  try {
    const wpResponse = await fetch(`${wpOrigin}/contact-us/`, {
      method: 'POST',
      body: formData,
      headers: {
        Accept: 'text/html',
        Referer: `${wpOrigin}/contact-us/`,
      },
      redirect: 'manual',
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (wpResponse.status >= 300 && wpResponse.status < 400) {
      return NextResponse.json(
        {
          ok: true,
          formId: 9,
          message: 'Thank you for contacting Kalasmruti by SSCC. Our team will reach out shortly.',
        },
        { status: 200, headers: NO_STORE_HEADERS },
      );
    }

    if (!wpResponse.ok) {
      return NextResponse.json(
        { error: 'Unable to submit the contact form right now. Please try again shortly.' },
        { status: 502, headers: NO_STORE_HEADERS },
      );
    }

    const responseHtml = await wpResponse.text();
    const result = parseGravityFormSubmissionResult(responseHtml, CONTACT_GRAVITY_FORM_ID);

    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.message,
          ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
        },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      {
        ok: true,
        formId: 9,
        message: result.message,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    clearTimeout(timer);
    return NextResponse.json(
      { error: 'Unable to reach the contact form service. Please try again shortly.' },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}
