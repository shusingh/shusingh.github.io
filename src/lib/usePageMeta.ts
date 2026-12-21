import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

import { SITE_DESCRIPTION, SITE_ORIGIN, SITE_TITLE } from '@/lib/site';

export interface PageMeta {
  title?: string;
  description?: string;
  ogImage?: string;
  type?: 'website' | 'article';
  noIndex?: boolean;
}

function setMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function setCanonical(href: string) {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', 'canonical');
    document.head.appendChild(element);
  }
  element.setAttribute('href', href);
}

/**
 * Sets the document title and the page's description, canonical URL, Open Graph, Twitter and robots tags.
 * The static HTML written at build time (scripts/build-static-meta.ts) carries the same values for crawlers.
 */
export function usePageMeta({ title, description = SITE_DESCRIPTION, ogImage, type = 'website', noIndex = false }: PageMeta = {}) {
  const { pathname } = useLocation();
  const url = `${SITE_ORIGIN}${pathname === '/' ? '' : pathname}`;
  const fullTitle = title ? `${title} | Shubham Singh` : SITE_TITLE;
  const image = ogImage ?? `${SITE_ORIGIN}/og/default.png`;

  useEffect(() => {
    document.title = fullTitle;
    setCanonical(url);
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:image', image);
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:image', image);
    setMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');
  }, [fullTitle, description, url, type, image, noIndex]);
}
