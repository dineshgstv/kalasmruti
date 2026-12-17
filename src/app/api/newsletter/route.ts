import { NextResponse, type NextRequest } from 'next/server';

import { getWpOrigin, wpFetchHtml } from '@/lib/wp/client';
import {
  DEFAULT_WPSF_FORM_ALIAS,
  parseWpsfAjaxResponse,
  parseWpsfFrontendConfig,
} from '@/lib/wp/subscription-form';

interface NewsletterPayload {
  wpsf_email?: string;
  email?: string;
  form_alias?: string;
}

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' } as const;
const SUBMIT_TIMEOUT_MS = 8000;

export async function POST(request: NextRequest) {
  let body: NewsletterPayload;
  try {
    body = (await request.json()) as NewsletterPayload;
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const email = (body.wpsf_email ?? body.email ?? '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: 'Please enter a valid email address.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const wpOrigin = getWpOrigin();
  const pageHtml = (await wpFetchHtml('/contact-us/')) ?? (await wpFetchHtml('/'));
  const wpsfConfig = pageHtml ? parseWpsfFrontendConfig(pageHtml, wpOrigin) : null;

  if (!wpsfConfig) {
    return NextResponse.json(
      { error: 'Subscription service is temporarily unavailable. Please try again shortly.' },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }

  const formAlias = body.form_alias?.trim() || wpsfConfig.formAlias || DEFAULT_WPSF_FORM_ALIAS;
  const formData = new URLSearchParams({ wpsf_email: email }).toString();
  const ajaxBody = new URLSearchParams({
    action: 'wpsf_form_process_action',
    _wpnonce: wpsfConfig.ajaxNonce,
    form_alias: formAlias,
    form_data: formData,
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SUBMIT_TIMEOUT_MS);

  try {
    const wpResponse = await fetch(wpsfConfig.ajaxUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        Accept: 'application/json, text/javascript, */*; q=0.01',
        Referer: `${wpOrigin}/contact-us/`,
      },
      body: ajaxBody.toString(),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!wpResponse.ok) {
      return NextResponse.json(
        { error: 'Unable to subscribe right now. Please try again shortly.' },
        { status: 502, headers: NO_STORE_HEADERS },
      );
    }

    const rawText = await wpResponse.text();
    const result = parseWpsfAjaxResponse(rawText);

    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      {
        ok: true,
        plugin: 'wp-subscription-forms',
        formAlias,
        message: result.message,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    clearTimeout(timer);
    return NextResponse.json(
      { error: 'Unable to reach the subscription service. Please try again shortly.' },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}
