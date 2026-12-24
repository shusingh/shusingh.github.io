import { READING_STRINGS as S } from './constants';
import { CheckIcon, LinkIcon } from './icons';
import styles from './ReadingTools.module.css';
import { useCopy } from './useCopy';
import { viewHref, type ReadingView } from './view';

/** Copies the address of the whole piece, in the view being read, without any section or filter the reader arrived by. */
export function CopyLinkButton({ pathname, view }: { pathname: string; view: ReadingView }) {
  const { state, copy } = useCopy({ copied: S.link.announceCopied, refused: S.link.announceRefused });
  return (
    <button
      type="button"
      className={styles.tool}
      data-copy-link=""
      data-state={state}
      onClick={() => void copy(`${window.location.origin}${viewHref(pathname, view)}`)}
    >
      {state === 'copied' ? <CheckIcon /> : <LinkIcon />}
      <span className={styles.toolLabel} data-widest={S.link.copy}>
        {state === 'copied' ? S.link.copied : state === 'refused' ? S.link.refused : S.link.copy}
      </span>
    </button>
  );
}
