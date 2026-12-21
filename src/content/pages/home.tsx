/** Home page words: the hero and the Now summary. */
export const HOME = {
  role: (
    <>
      I build <strong>production agentic AI systems</strong> and the infrastructure they run on at Amazon.
    </>
  ),
  intro: (
    <>
      My work cut monthly ticket escalations from <strong>about 50 to 5</strong> and reduced control launch times from{' '}
      <strong>20+ weeks to under 2 days</strong>.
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
