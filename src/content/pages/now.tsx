import { Link } from 'react-router-dom';

/** The Now page's words. */
export const NOW = {
  /** The month these words were last revised, as YYYY-MM. Change it whenever the words change; the site shows it. */
  updated: '2026-12',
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
      label: 'Benchmarking',
      value: (
        <p>
          In <Link className="text-link" to="/projects/switchyard">Switchyard</Link>, I tested how four model replicas share a single GPU.
          Routing requests to reuse cached prompts beat my more elaborate queue estimator.
          I wrote about why in <Link className="text-link" to="/writing/four-queues-one-gpu">Four queues, one GPU</Link>.
        </p>
      ),
    },
    {
      label: 'Isolation',
      value: (
        <p>
          With <Link className="text-link" to="/projects/roundhouse">Roundhouse</Link>, I’m exploring how quickly an agent can
          get its own isolated machine. Restoring a snapshot took 108 ms in my tests. A warm sandbox ran its first command in 3.2 ms.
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
