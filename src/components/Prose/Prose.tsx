import { MDXProvider } from '@mdx-js/react';
import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useMemo,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type HTMLAttributes,
  type ImgHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type TableHTMLAttributes,
} from 'react';
import { Link } from 'react-router-dom';

import { CopyCodeButton } from '@/features/reading/CopyCodeButton';
import { captionOf } from '@/features/reading/articleText';
import { READING_STRINGS } from '@/features/reading/constants';
import { ExpandButton } from '@/features/reading/ExpandButton';
import { FigureViewerProvider } from '@/features/reading/FigureViewer';
import { SectionHeading } from '@/features/reading/SectionLink';
import { useArticleBody } from '@/features/reading/useArticleBody';
import { asset, isExternal } from '@/lib/asset';
import { artwork } from '@/lib/mode';
import { useMode } from '@/lib/theme';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useScrollRegion } from '@/lib/useScrollRegion';
import { emphasis, syntax } from '@/reading/reading';

import styles from './Prose.module.css';
// After the module styles, so the essay treatment wins ties.
import '@/reading/reading.css';

function MdxLink({ href = '', children, target, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  let link: ReactElement;
  if (href.startsWith('/') && !isExternal(href)) {
    link = <Link to={href}>{children}</Link>;
  } else {
    const external = /^https?:/.test(href) || target === '_blank';
    link = (
      <a href={asset(href)} target={external ? '_blank' : target} rel={external ? 'noreferrer' : rest.rel} {...rest}>
        {children}
        {external ? <span className="visually-hidden"> (opens in a new tab)</span> : null}
      </a>
    );
  }
  // A linked image keeps its link; the Expand button sits beside it, never inside it.
  const image = onlyImage(children);
  return image?.alt ? <ImageFrame image={image}>{link}</ImageFrame> : link;
}

/** True inside an ImageFrame, so the image it holds does not add a second Expand button. */
const FramedContext = createContext(false);

/** An article image with an Expand button over its top corner, opening it in the figure viewer. */
function ImageFrame({ image, children }: { image: ImgHTMLAttributes<HTMLImageElement>; children: ReactNode }) {
  const size = (v: unknown) => (Number(v) > 0 ? Number(v) : undefined);
  return (
    <FramedContext.Provider value>
      <span className={styles.frame}>
        {children}
        <ExpandButton
          name={image.alt ?? ''}
          describe={(button) => {
            const img = button.parentElement?.querySelector('img');
            if (!img) return null;
            return { kind: 'image', src: img.currentSrc || img.src, alt: image.alt ?? '', caption: captionOf(button), name: image.alt ?? '', width: size(image.width), height: size(image.height) };
          }}
        />
      </span>
    </FramedContext.Provider>
  );
}

function onlyImage(children: ReactNode): ImgHTMLAttributes<HTMLImageElement> | null {
  const items = Children.toArray(children).filter((c) => !(typeof c === 'string' && !c.trim()));
  const [first] = items;
  return items.length === 1 && isValidElement(first) && first.type === MdxImage ? (first.props as ImgHTMLAttributes<HTMLImageElement>) : null;
}

/**
 * An animated GIF always gets a Pause and Play button (WCAG 2.2.2), and starts paused, as its poster frame,
 * when the reader asks for reduced motion.
 */
function MdxImage(props: ImgHTMLAttributes<HTMLImageElement>) {
  const { src = '', alt = '', ...rest } = props;
  const reduced = useReducedMotion();
  const framed = useContext(FramedContext);
  const [choice, setChoice] = useState<boolean | null>(null);
  const url = asset(artwork(src, useMode()));
  // A decorative image (empty alt) is not a figure to inspect, so it gets no Expand button.
  const frame = (node: ReactElement) => (framed || !alt ? node : <ImageFrame image={props}>{node}</ImageFrame>);
  if (!/\.gif$/i.test(src)) return frame(<img loading="lazy" decoding="async" {...rest} src={url} alt={alt} />);
  const playing = choice ?? !reduced;
  return frame(
    <span className={styles.still}>
      <img {...rest} src={playing ? url : url.replace(/\.gif$/i, '-poster.jpg')} alt={alt} loading="lazy" decoding="async" />
      <button type="button" className={styles.play} onClick={() => setChoice(!playing)}>
        {playing ? 'Pause the animation' : 'Play the animation'}
      </button>
    </span>,
  );
}

function MdxTable(props: TableHTMLAttributes<HTMLTableElement>) {
  const { ref, regionProps } = useScrollRegion<HTMLDivElement>('Table, scrolls sideways');
  return (
    <div ref={ref} className={styles.tableWrap} {...regionProps}>
      <table {...props} />
    </div>
  );
}

/**
 * The name of a code block that scrolls sideways, distinct within the article: its language and the section it
 * sits in, numbered when a section holds more than one block.
 */
function codeRegionLabel(pre: HTMLPreElement): string {
  const S = READING_STRINGS.code;
  const block = pre.parentElement;
  const language = /(?:^|\s)language-(\S+)/.exec(pre.querySelector('code')?.className ?? '')?.[1];
  let section: string | undefined;
  let n = 0;
  for (const el of pre.closest('[data-article-body]')?.querySelectorAll(`[data-section-heading], .${styles.code}`) ?? []) {
    if (el.hasAttribute('data-section-heading')) {
      section = el.querySelector(':scope > :is(h2, h3)')?.textContent?.trim();
      n = 0;
    } else n += 1;
    if (el === block) break;
  }
  return S.region({ n: Math.max(n, 1), language: language ? S.languages[language] : undefined, section });
}

/** A code block with a Copy button; the button sits outside the scrolling box, so it stays put. */
function MdxPre(props: HTMLAttributes<HTMLPreElement>) {
  const { ref, regionProps } = useScrollRegion<HTMLPreElement>(codeRegionLabel);
  return (
    <div className={styles.code}>
      <pre ref={ref} {...props} {...regionProps} />
      <CopyCodeButton target={ref} />
    </div>
  );
}

/** Section headings are followed by a link mark that shares the section (src/features/reading/SectionLink). */
function MdxH2(props: HTMLAttributes<HTMLHeadingElement>) {
  return <SectionHeading level={2} {...props} />;
}

function MdxH3(props: HTMLAttributes<HTMLHeadingElement>) {
  return <SectionHeading level={3} {...props} />;
}

const components = { a: MdxLink, img: MdxImage, MdxA: MdxLink, MdxImg: MdxImage, table: MdxTable, pre: MdxPre, h2: MdxH2, h3: MdxH3 };

/** Essay code blocks get highlight.js markup for the grammars src/reading/reading.ts registers; the text is unchanged. */
function EssayCode({ children, className, ...rest }: HTMLAttributes<HTMLElement>) {
  const language = className?.replace(/^language-/, '');
  const html = language && typeof children === 'string' ? syntax(children, language) : undefined;
  if (html) return <code className={className} {...rest} dangerouslySetInnerHTML={{ __html: html }} />;
  return (
    <code className={className} {...rest}>
      {children}
    </code>
  );
}

/** Components for one essay: its single editorial highlight (src/reading/reading.ts) and highlighted code. */
function essayComponents(slug: string) {
  const selection = emphasis[slug];
  function accent(node: ReactNode): ReactNode {
    if (typeof node !== 'string' || !selection) return node;
    const at = node.indexOf(selection);
    if (at < 0) return node;
    return [node.slice(0, at), <mark key="highlight">{node.slice(at, at + selection.length)}</mark>, node.slice(at + selection.length)];
  }
  function Paragraph({ children, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
    return (
      <p {...rest}>
        {Children.map(children, (child) => {
          if (isValidElement(child) && (child.type === 'strong' || child.type === 'em')) {
            const element = child as ReactElement<{ children?: ReactNode }>;
            return cloneElement(element, {}, accent(element.props.children));
          }
          return accent(child);
        })}
      </p>
    );
  }
  return { ...components, p: Paragraph, code: EssayCode };
}

/**
 * MDX body. Pass `essay` (the essay's slug) for the essay reading treatment in src/reading/reading.css.
 * The root is the article body the reading tools measure (`data-article-body`).
 */
export function Prose({ children, className, essay }: { children: ReactNode; className?: string; essay?: string }) {
  const mdxComponents = useMemo(() => (essay ? essayComponents(essay) : components), [essay]);
  const root = useRef<HTMLDivElement>(null);
  useArticleBody(root);
  return (
    <MDXProvider components={mdxComponents}>
      <FigureViewerProvider>
        <div ref={root} data-article-body="" className={`${styles.prose} ${className ?? ''}${essay ? ' essay' : ''}`}>
          {children}
        </div>
      </FigureViewerProvider>
    </MDXProvider>
  );
}
