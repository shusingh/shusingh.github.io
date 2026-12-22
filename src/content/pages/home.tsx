/** Home page words: the hero and the Now summary. */
export const HOME = {
  role: (
    <>
      I build <strong>production agentic AI systems</strong> and the infrastructure they run on at Amazon.
    </>
  ),
  intro: (
    <>
      I work across the stack, from backend services and data pipelines on AWS to the frontends people use every day. Lately
      most of that is retrieval, evaluation and guardrails for LLM systems.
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
