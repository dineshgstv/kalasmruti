import { stripHtmlTags } from '@/lib/html/sanitize';

export const DEFAULT_WPSF_FORM_ALIAS = 'subscribe';

export interface WpsfFrontendConfig {
  ajaxUrl: string;
  ajaxNonce: string;
  formAlias: string;
}

export interface WpsfSubmissionResult {
  ok: boolean;
  status: number;
  message: string;
}

/**
 * Extracts `wpsf_frontend_obj` (ajax_url, ajax_nonce) and form alias from a
 * WordPress page rendered with the `wp-subscription-forms` plugin.
 */
export function parseWpsfFrontendConfig(html: string, wpOrigin: string): WpsfFrontendConfig | null {
  const objMatch = html.match(/var\s+wpsf_frontend_obj\s*=\s*(\{[\s\S]*?\})\s*;/i);
  if (!objMatch?.[1]) return null;

  let parsed: { ajax_url?: unknown; ajax_nonce?: unknown };
  try {
    parsed = JSON.parse(objMatch[1]) as { ajax_url?: unknown; ajax_nonce?: unknown };
  } catch {
    return null;
  }

  const ajaxNonce = typeof parsed.ajax_nonce === 'string' ? parsed.ajax_nonce.trim() : '';
  if (!ajaxNonce) return null;

  const rawAjaxUrl = typeof parsed.ajax_url === 'string' ? parsed.ajax_url.trim() : '';
  const ajaxUrl = rawAjaxUrl || `${wpOrigin.replace(/\/+$/, '')}/wp-admin/admin-ajax.php`;

  const aliasMatch = html.match(/data-form-alias=["']([^"']+)["']/i);
  const formAlias = aliasMatch?.[1]?.trim() || DEFAULT_WPSF_FORM_ALIAS;

  return {
    ajaxUrl,
    ajaxNonce,
    formAlias,
  };
}

/**
 * Parses the `wp-admin/admin-ajax.php` response from `wpsf_form_process_action`.
 */
export function parseWpsfAjaxResponse(rawText: string): WpsfSubmissionResult {
  let payload: unknown = rawText;

  try {
    payload = JSON.parse(rawText);
    if (typeof payload === 'string') {
      payload = JSON.parse(payload);
    }
  } catch {
    return {
      ok: false,
      status: 500,
      message: 'Unexpected response from subscription service. Please try again.',
    };
  }

  if (!payload || typeof payload !== 'object') {
    return {
      ok: false,
      status: 500,
      message: 'Unexpected response from subscription service. Please try again.',
    };
  }

  const record = payload as { status?: unknown; message?: unknown };
  const status = Number(record.status) || 400;
  const rawMessage = typeof record.message === 'string' ? record.message : '';
  const message = stripHtmlTags(rawMessage);

  if (status === 200) {
    return {
      ok: true,
      status: 200,
      message: message || 'Subscribed! You will be the first to know about our upcoming events.',
    };
  }

  return {
    ok: false,
    status,
    message: message || 'Subscription failed. Please try again.',
  };
}
