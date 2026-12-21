import type { ReactNode } from 'react';

import { SITE } from '../site';

/*
 * The resume, transcribed from public/Shubham_Resume.pdf.
 * The phone number on the PDF is left off this web version on purpose; the PDF itself is linked.
 */

export interface ResumeGroup {
  title: string;
  stack: string;
  items: ReactNode[];
}

export const RESUME = {
  summary: (
    <>
      <strong>Software engineer (SDE II) at Amazon</strong> with four years building production backend and distributed systems on
      AWS, now focused on <strong>agentic AI</strong>: RAG on Bedrock, evaluation harnesses, and guardrails that make LLM systems safe
      to ship.
    </>
  ),
  contact: [
    { label: 'Seattle, WA' },
    { label: SITE.email, href: `mailto:${SITE.email}` },
    { label: 'linkedin.com/in/shusingh', href: SITE.links.linkedin },
    { label: 'github.com/shusingh', href: SITE.links.github },
  ],
  employer: {
    name: 'Amazon',
    place: 'Seattle, WA',
    period: 'Aug 2022 – Present',
    roles: 'SDE II (Oct 2025 – Present) · SDE I (Aug 2022 – Oct 2025)',
  },
  groups: [
    {
      title: 'ComplianceIQ: Agentic AI Platform',
      stack: 'Bedrock, AgentCore, Strands, MCP',
      items: [
        <>
          Led design and delivery of a citation-grounded Q&amp;A platform on Bedrock for 5 partner teams; owned backend and UI
          architecture and directed <strong>3 junior engineers</strong>, cutting escalated engineering tickets from ~50 to{' '}
          <strong>~5 per month</strong>.
        </>,
        <>
          Extended the agent from answering to acting: built tools over the knowledge base and data catalog systems and integrated
          downstream MCP servers, so risk managers configure a control launch by stating intent (“clone control X, but change Y”) in{' '}
          <strong>minutes instead of hours</strong>, behind audited tool calls and human approval.
        </>,
        <>
          Designed a fail-closed grounding policy (Bedrock Guardrails, Automated Reasoning checks) that declines rather than returns
          an unsupported claim, cutting unsupported answers from ~45% on the base model to <strong>none detected</strong>.
        </>,
        <>
          Built the evaluation harness that gates every release: a 500+ case suite covering grounding, citation correctness, and
          refusal behavior, with <strong>99% of answers</strong> passing citation verification in the suite and production.
        </>,
        <>Stood up agent-to-agent (A2A) infrastructure so other teams’ agents can invoke the Strands agent as a reusable capability.</>,
      ],
    },
    {
      title: 'Regulatory Control Launch Platform',
      stack: 'Step Functions, DynamoDB, Java, React, TypeScript',
      items: [
        <>
          Owned UI design (HLD and LLD) and delivery for a platform running <strong>2,000+ regulatory control launches per year</strong>,
          replacing a manual, multi-team process and cutting launch time from 20+ weeks to <strong>under 2 days</strong>.
        </>,
        <>
          Designed and built a Pre-Launch Testing platform that validates each control against <strong>~10 downstream systems</strong>{' '}
          and blocks faulty launches, replacing post-launch investigations that meant chasing 10+ teams.
        </>,
        <>
          Architected a Step Functions workflow orchestrator to replace brittle Lambda chains, running marketplaces in parallel so one
          failure never blocks the others and each is recorded for risk managers; cut failure rate from <strong>8% to under 1%</strong>.
        </>,
      ],
    },
    {
      title: 'Compliance Data Pipeline',
      stack: 'PySpark, AWS',
      items: [
        <>
          Led a regulatory schema migration across <strong>27 data streams</strong> in one week, coordinating ~30 teams with no
          compliance gap.
        </>,
        <>
          Built a PySpark compliance pipeline that quarantines invalid records instead of failing the batch, with schema versioning and
          field-level validation across <strong>30M+ records per month</strong>.
        </>,
      ],
    },
  ] as ResumeGroup[],
  projects: [
    {
      title: 'Agent Replay',
      to: '/projects/agent-replay',
      stack: 'React, TypeScript, Canvas, Web Workers',
      year: '2026',
      text: (
        <>
          Time-travel debugger for OpenTelemetry-style LLM agent traces: scrub runs like video, replay token streams, and diff two runs.
          Renders <strong>50k+ spans at 60fps</strong> via structure-of-arrays geometry, segment-tree culling, and LOD aggregation.
        </>
      ),
    },
    {
      title: 'Michi',
      to: '/projects/trip-planner',
      stack: 'Go, React, TypeScript, Groq, MapLibre GL',
      year: '2026',
      text: (
        <>
          Full-stack AI trip planner: a Go serverless backend calls Groq (Llama 3.3 70B) with per-IP token-bucket rate limiting; a
          React frontend maps results live.
        </>
      ),
    },
    {
      title: 'Giskard',
      to: '/projects/giskard-oss',
      stack: 'Python, LLM Evaluation',
      year: '2026',
      text: (
        <>
          Merged JsonValid, a JSON Schema validation check for LLM outputs, into Giskard’s open-source eval library (
          <strong>v3.0.0</strong>).
        </>
      ),
    },
  ],
  skills: [
    { label: 'Languages', value: 'Python, TypeScript, Java, Go, SQL' },
    { label: 'AI & Data', value: 'Bedrock, RAG, BM25/kNN retrieval, OpenSearch, Guardrails, PySpark, Postgres, Redis' },
    { label: 'Cloud & Application', value: 'Step Functions, Lambda, DynamoDB, S3, SQS/SNS, EventBridge, CDK, Docker, React, FastAPI' },
  ],
  education: [{ school: 'Indiana University Bloomington', degree: 'M.S. in Data Science', period: 'Jan 2021 – Jul 2022' }],
};
