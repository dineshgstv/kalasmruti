import { parseFragment, serialize } from 'parse5';

const BLOCKED_TAGS = new Set(['script', 'style', 'iframe', 'object', 'embed', 'form', 'input']);
const ALLOWED_LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

interface AstNode {
  nodeName: string;
  tagName?: string;
  attrs?: Array<{ name: string; value: string }>;
  childNodes?: AstNode[];
  value?: string;
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

export function stripShortcodes(raw: string): string {
  return raw
    .replace(/\[\/?vc_[^\]]*\]/gi, '')
    .replace(/\[\/?vcex_[^\]]*\]/gi, '')
    .replace(/\[\/?aigpl[^\]]*\]/gi, '')
    .replace(/\[\/?rev_slider[^\]]*\]/gi, '')
    .replace(/\[\/?gravityform[^\]]*\]/gi, '')
    .replace(/\[\/?booking[^\]]*\]/gi, '')
    .trim();
}

function sanitizeHref(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('/')) return trimmed || null;
  try {
    const parsed = new URL(trimmed);
    return ALLOWED_LINK_PROTOCOLS.has(parsed.protocol) ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function walkAndClean(node: AstNode): AstNode | null {
  if (node.tagName && BLOCKED_TAGS.has(node.tagName.toLowerCase())) {
    return null;
  }

  if (node.attrs) {
    node.attrs = node.attrs.filter((attr) => {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'style') return false;
      if (name === 'href' || name === 'src') {
        const clean = sanitizeHref(attr.value);
        if (!clean) return false;
        attr.value = clean;
      }
      return true;
    });
  }

  if (node.childNodes) {
    node.childNodes = node.childNodes
      .map((child) => walkAndClean(child))
      .filter((child): child is AstNode => child !== null);
  }

  return node;
}

export function sanitizeWpHtml(rawHtml: string): string {
  const withoutShortcodes = stripShortcodes(rawHtml);
  const fragment = parseFragment(withoutShortcodes);
  walkAndClean(fragment as unknown as AstNode);
  return serialize(fragment).trim();
}

export function stripHtmlTags(rawHtml: string): string {
  return decodeHtmlEntities(
    rawHtml
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  );
}
