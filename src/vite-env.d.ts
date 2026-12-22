/// <reference types="vite/client" />

declare module '*.mdx' {
  import type { ComponentType } from 'react';
  export const frontmatter: unknown;
  const Component: ComponentType;
  export default Component;
}

declare module '*.module.css' {
  const classes: Record<string, string>;
  export default classes;
}

declare module 'virtual:content-text' {
  /** Plain text of each case study, project and essay, keyed "work:slug", "projects:slug" or "writing:slug". */
  const text: Record<string, string>;
  export default text;
}

/** Month and place of the last change to the Now page, injected by vite.config.ts. */
declare const __NOW_DATE__: string;

declare module 'virtual:content-headings' {
  import type { Heading } from '@/catalog/extract';
  /** Each article's h2 to h4 headings with their rendered ids, keyed like virtual:content-text. */
  const headings: Record<string, Heading[]>;
  export default headings;
}

declare module 'virtual:frontmatter' {
  const metadata: Record<string, unknown>;
  export default metadata;
}
