import { useSearchParams } from 'react-router-dom';

import { ParticleField } from '@/components/ParticleField/ParticleField';
import { FORMS } from '@/particles/forms';

import styles from './LabPage.module.css';

/** Development page for tuning the particle field on its own. Not linked from the site. */
export function LabPage() {
  const [params] = useSearchParams();
  const flag = (k: string) => params.has(k);
  return (
    <main className={styles.page}>
      <ParticleField
        className={styles.field}
        forms={FORMS}
        startIndex={Number(params.get('form') ?? 0)}
        skipIntro={flag('skipIntro')}
        keepQuality={flag('keepQuality')}
        forceCanvas={flag('canvas')}
        forceReduced={flag('reduced')}
        holdSeconds={params.has('hold') ? Number(params.get('hold')) : undefined}
      />
    </main>
  );
}
