import { mailto, SITE } from '../site';

/** The About page's words (the long first paragraph is broken into three between sentences). */
export const ABOUT = {
  lede: (
    <>
      <strong>SDE II at Amazon, Seattle.</strong> I build production agentic AI systems and the distributed infrastructure they run
      on.
    </>
  ),
  body: [
    <>
      I've been at Amazon since August 2022 (SDE II since October 2025), building production backend and distributed systems on
      AWS.
    </>,
    <>
      These days I lead ComplianceIQ, an agentic AI platform on Bedrock: citation-grounded answers, a fail-closed grounding
      policy, an eval harness that gates every release, and MCP tools that let the agent act on a risk manager's intent behind human
      approval.
    </>,
    <>
      Before that I shipped the regulatory control launch platform (20+ weeks to under 2 days per launch), its pre-launch testing
      orchestrator, and a compliance data pipeline handling 30M+ records a month.
    </>,
    <>
      What I actually care about is the production path. Most agentic-system talk online is demos that fall over at the first edge
      case. The interesting parts to me are the boring ones: idempotency, audit trails, retry semantics, the schema of human
      feedback. The stuff that turns a flashy notebook into something a compliance team can actually trust.
    </>,
    <>
      My day to day is <strong>Java</strong> for AWS backend infrastructure, <strong>Python</strong> for agents and ML work, and{' '}
      <strong>TypeScript</strong> for frontends and tooling. I write <strong>Go</strong> on side projects. I'm comfortable owning
      features end to end from HLD through rollout, sometimes as the sole HLD author for cross-team programs.
    </>,
    <>
      Outside work I'm at the gym at 5 AM, out doing street photography with a Fujifilm X100VI, or somewhere in a non-fiction stack.
      Lately: Taoist philosophy and re-reading Kleppmann.
    </>,
    <>
      If you're building serious AI infrastructure and looking for engineers who care about the production path,{' '}
      <a className="text-link" href={mailto}>
        get in touch
      </a>
      .
    </>,
  ],
  facts: [
    { label: 'Role', value: 'SDE II, Amazon · Seattle' },
    { label: 'Working on', value: 'Agentic AI on Bedrock: RAG, evaluation harnesses, guardrails, MCP and A2A' },
    { label: 'Stack', value: 'Python · TypeScript · Java · Go · SQL · AWS (Bedrock, Step Functions, Lambda, DynamoDB, OpenSearch)' },
    { label: 'Education', value: 'M.S. Data Science, Indiana University Bloomington' },
    { label: 'Off-hours', value: '5 AM gym · street photography (Fujifilm X100VI) · Taoist philosophy' },
  ],
  photo: { src: '/shubham.jpg', alt: 'Shubham Singh at Lake Union, Seattle' },
  resume: SITE.resumePdf,
};
