import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { POST } from '@/app/api/newsletter/route';
import { NewsletterBand } from '@/components/shared/NewsletterBand';
import { parseWpsfAjaxResponse, parseWpsfFrontendConfig } from '@/lib/wp/subscription-form';

const SAMPLE_WPSF_PAGE_HTML = `
<html>
  <head>
    <script id="wpsf-frontend-script-js-extra">
      var wpsf_frontend_obj = {"ajax_url":"https://kalasmruti.com/wp-admin/admin-ajax.php","ajax_nonce":"13787a5e71"};
    </script>
  </head>
  <body>
    <div class="wpsf-form-wrap wpsf-template-4 wpsf-subscribe">
      <form method="post" action="" class="wpsf-subscription-form" data-form-alias="subscribe">
        <input type="email" name="wpsf_email" class="wpsf-email" placeholder="Enter your email address" />
      </form>
    </div>
  </body>
</html>
`;

describe('wp-subscription-forms parser', () => {
  it('extracts ajaxUrl, ajaxNonce, and formAlias from WordPress HTML', () => {
    expect(parseWpsfFrontendConfig(SAMPLE_WPSF_PAGE_HTML, 'https://kalasmruti.com')).toEqual({
      ajaxUrl: 'https://kalasmruti.com/wp-admin/admin-ajax.php',
      ajaxNonce: '13787a5e71',
      formAlias: 'subscribe',
    });
  });

  it('parses wp-subscription-forms AJAX responses', () => {
    expect(
      parseWpsfAjaxResponse(
        JSON.stringify({ status: 200, message: '<p>Thank you for subscribing!</p>' }),
      ),
    ).toEqual({
      ok: true,
      status: 200,
      message: 'Thank you for subscribing!',
    });

    expect(
      parseWpsfAjaxResponse(
        JSON.stringify({ status: 403, message: 'Please enter the email address.' }),
      ),
    ).toEqual({
      ok: false,
      status: 403,
      message: 'Please enter the email address.',
    });
  });
});

describe('POST /api/newsletter (wp-subscription-forms proxy)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects invalid email addresses before calling WordPress', async () => {
    const req = new NextRequest('http://localhost:3000/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ wpsf_email: 'not-an-email' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Please enter a valid email address.' });
  });

  it('submits subscription to WordPress wpsf_form_process_action and returns confirmation', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(SAMPLE_WPSF_PAGE_HTML, { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ status: 200, message: 'Thank you for subscribing to our updates.' }),
          { status: 200 },
        ),
      );

    const req = new NextRequest('http://localhost:3000/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ wpsf_email: 'asha@example.com', form_alias: 'subscribe' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      plugin: 'wp-subscription-forms',
      formAlias: 'subscribe',
      message: 'Thank you for subscribing to our updates.',
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const ajaxCall = fetchMock.mock.calls[1];
    expect(ajaxCall?.[0]).toBe('https://kalasmruti.com/wp-admin/admin-ajax.php');
    const params = new URLSearchParams(ajaxCall?.[1]?.body as string);
    expect(params.get('action')).toBe('wpsf_form_process_action');
    expect(params.get('_wpnonce')).toBe('13787a5e71');
    expect(params.get('form_alias')).toBe('subscribe');
    expect(params.get('form_data')).toBe('wpsf_email=asha%40example.com');
  });
});

describe('NewsletterBand component', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('submits wpsf_email and renders confirmation message', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          plugin: 'wp-subscription-forms',
          formAlias: 'subscribe',
          message: 'Subscribed via WPSF!',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const { container } = render(<NewsletterBand />);
    const formEl = container.querySelector('form[data-wpsf-form-alias="subscribe"]');
    expect(formEl).not.toBeNull();

    const emailInput = screen.getByPlaceholderText('Enter your email address');
    expect(emailInput).toHaveAttribute('name', 'wpsf_email');

    fireEvent.change(emailInput, { target: { value: 'asha@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Subscribed via WPSF!');
    });
  });
});
