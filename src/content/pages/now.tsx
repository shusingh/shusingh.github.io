/** The Now page's words. */
export const NOW = {
  /** The month these words were last revised, as YYYY-MM. Change it whenever the words change; the site shows it. */
  updated: '2026-09',
  title: "What I'm working on",
  lede: (
    <>
      A snapshot of what's holding my attention right now: current work, what I'm reading, what I'm trying to learn. Inspired by{' '}
      <a className="text-link" href="https://nownownow.com/about" target="_blank" rel="noreferrer">
        Derek Sivers' /now page
      </a>{' '}
      convention.
    </>
  ),
  entries: [
    {
      label: 'Building',
      value: (
        <p>
          Taking the compliance agent at Amazon from answering to acting: tools over the knowledge base and data catalog, downstream
          MCP servers, and human approval on every change.
        </p>
      ),
    },
    {
      label: 'Shipping',
      value: (
        <p>
          <strong>ComplianceIQ</strong> releases, each gated by a 500+ case eval harness covering grounding, citation correctness, and
          refusal behavior, plus A2A so other teams' agents can call ours.
        </p>
      ),
    },
    {
      label: 'Learning',
      value: (
        <p>
          DSPy and structured prompt optimization. Specifically, where it beats hand-tuned templates and where the abstraction gets in
          the way of debuggability.
        </p>
      ),
    },
    {
      label: 'Reading',
      value: (
        <ul>
          <li>
            <em>The Courage to Be Disliked</em> <span className="muted">by Kishimi &amp; Koga</span>
          </li>
          <li>
            <em>Designing Data-Intensive Applications</em> <span className="muted">by Kleppmann (re-read)</span>
          </li>
          <li>
            <em>The Way of Chuang Tzu</em> <span className="muted">by Merton</span>
          </li>
        </ul>
      ),
    },
    {
      label: 'Watching',
      value: (
        <p>
          The Bedrock AgentCore + Strands ecosystem closely, especially where AWS lands the primitives versus where it leaves room for
          framework competition.
        </p>
      ),
    },
    {
      label: 'Outside work',
      value: (
        <ul>
          <li>5 AM gym, four days a week</li>
          <li>Street photography on the Fujifilm X100VI</li>
          <li>Taoist philosophy, currently reading Chuang Tzu</li>
        </ul>
      ),
    },
  ],
};
