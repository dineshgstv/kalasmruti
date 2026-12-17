type JsonLd = Record<string, unknown>;

export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function absolute(siteUrl: string, path: string): string {
  return new URL(path, siteUrl).toString();
}

export function graph(...nodes: JsonLd[]): JsonLd {
  return { '@context': 'https://schema.org', '@graph': nodes };
}

export function organizationJsonLd(
  siteUrl: string,
  name: string,
  logoUrl: string,
  sameAs: readonly string[] = [],
): JsonLd {
  return {
    '@type': 'PerformingArtsTheater',
    '@id': absolute(siteUrl, '/#organization'),
    name,
    url: absolute(siteUrl, '/'),
    logo: { '@type': 'ImageObject', url: logoUrl },
    ...(sameAs.length > 0 ? { sameAs: [...sameAs] } : {}),
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'GSTV Campus, Beside Iscon Temple, S.G. Highway',
      addressLocality: 'Ahmedabad',
      addressRegion: 'Gujarat',
      postalCode: '380015',
      addressCountry: 'IN',
    },
    telephone: '+91 6357936893',
    email: 'kalasmrutisscc@gmail.com',
  };
}

export function webSiteJsonLd(siteUrl: string, name: string, description: string): JsonLd {
  return {
    '@type': 'WebSite',
    '@id': absolute(siteUrl, '/#website'),
    name,
    description,
    url: absolute(siteUrl, '/'),
    inLanguage: 'en-US',
    publisher: { '@id': absolute(siteUrl, '/#organization') },
  };
}

export interface BreadcrumbItem {
  label: string;
  href: string | null;
}

export function breadcrumbJsonLd(siteUrl: string, items: readonly BreadcrumbItem[]): JsonLd {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.label,
      ...(item.href ? { item: absolute(siteUrl, item.href) } : {}),
    })),
  };
}
