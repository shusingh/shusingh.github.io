/** Home page words: the hero and the Now summary. */
export const HOME = {
  role: (
    <>
      I’m a software engineer at Amazon, based in Seattle.
    </>
  ),
  intro: (
    <>
      I build AI systems, backend infrastructure, and web applications. Outside of work, I explore new ideas, build things out of
      curiosity, and occasionally write about what I learn.
    </>
  ),
  now: [
    {
      label: 'Building',
      value: 'ComplianceIQ at Amazon: a citation-grounded agent that now acts on intent through MCP tools, behind human approval.',
    },
    { label: 'Learning', value: 'DSPy and structured prompt optimization, especially where it beats hand-tuned templates.' },
    {
      label: 'Reading',
      value: (
        <>
          <span className="muted">Currently:</span> <em>The Courage to Be Disliked</em> · <em>Designing Data-Intensive Applications</em> (re-read)
        </>
      ),
    },
    { label: 'Outside work', value: '5 AM gym · street photography (Fujifilm X100VI) · Taoist philosophy' },
  ],
};
