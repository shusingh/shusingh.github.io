/** Night colours of the small scenes and what each becomes on the pale day ground. */
const TABLE: Record<string, string> = {
  '#ffeed0': '#17403f', // paper
  '#80b4b6': '#3f8586', // sea
  '#ebbf6b': '#b67c12', // gold
  '#f28252': '#cc4418',
  '#ffc363': '#c07d08',
  '#86cdca': '#1c7f80',
  '#ffb29c': '#c94f3a',
  '#ecdfac': '#7a7026',
  '#fff5d9': '#0d2f2e', // the decode highlight
  // Shoreline: the moon becomes the sun, its path on the water and the reed heads turn with it.
  '#ffedc7': '#d9521f',
  '#e8ae58': '#e08a1e',
  '#88b7b3': '#33716f',
};
export const dayColour = (hex: string) => TABLE[hex] ?? '#17403f';
