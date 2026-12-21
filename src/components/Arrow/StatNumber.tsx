import { Arrow } from './Arrow';

/** A stat like "90% ↓" from the content, with the arrow drawn so it matches the type. */
export function StatNumber({ value }: { value: string }) {
  const m = /^(.*?)\s*([↓↑])\s*$/.exec(value);
  if (!m) return <>{value}</>;
  const down = m[2] === '↓';
  return (
    <>
      {m[1]}
      <Arrow dir={down ? 'down' : 'up'} className="stat-arrow" />
      <span className="visually-hidden">{down ? ' lower' : ' higher'}</span>
    </>
  );
}

/** Gold is for measured outcomes; a stat with no figure in it (say, "AI memory") is set quieter. */
export const statIsNumber = (value: string) => /\d/.test(value);
