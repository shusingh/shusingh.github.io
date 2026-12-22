import type { ReactNode } from 'react';

import { SITE } from '../site';

export interface ResumeGroup {
  title: string;
  stack: string;
  items: ReactNode[];
}

export const RESUME = {
  summary: (
    <>
      <strong>Software engineer (SDE II) at Amazon</strong> with four years building backend services and distributed
      systems on AWS. Recently focused on <strong>agentic AI</strong>, including RAG on Bedrock, evaluation harnesses,
      and guardrails for production LLMs.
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
          Led design and delivery of a Bedrock Q&amp;A platform with source citations, owning backend and frontend
          architecture as tech lead for 3 engineers. Adopted by 5 compliance teams, it cut{' '}
          <strong>engineering escalations by 90%</strong> (~50 to ~5 per month).
        </>,
        <>
          Built agent tools and MCP integrations that let risk managers configure regulatory control launches through
          natural-language requests, reducing <strong>setup from hours to minutes</strong> with human approval and audit
          logging.
        </>,
        <>
          Implemented fail-closed grounding with Bedrock Guardrails and Automated Reasoning to reject unsupported
          responses, cutting <strong>unsupported answers from ~45% to zero</strong> detected versus the base model.
        </>,
        <>
          Built a 500+ case evaluation harness that gates releases on grounding, citation correctness, and refusal
          behavior, with <strong>99% of answers passing citation verification</strong>.
        </>,
      ],
    },
    {
      title: 'Regulatory Control Launch Platform',
      stack: 'Step Functions, DynamoDB, Java, React, TypeScript',
      items: [
        <>
          Owned frontend architecture and implementation for a platform supporting 2,000+ regulatory control launches
          annually, replacing a manual, multi-team process and cutting{' '}
          <strong>launch time from 20+ weeks to under 2 days</strong>.
        </>,
        <>
          Designed and built a pre-launch testing platform that validates regulatory controls against ~10 downstream
          systems and blocks failing launches.
        </>,
        <>
          Replaced chained Lambda functions with a Step Functions orchestrator that runs marketplaces in parallel and
          isolates failures, cutting <strong>workflow failure rate from 8% to under 1%</strong>.
        </>,
      ],
    },
    {
      title: 'Compliance Data Pipeline',
      stack: 'PySpark, AWS',
      items: [
        <>
          Led a regulatory schema migration across <strong>27 data streams</strong> in one week, coordinating ~30 teams.
        </>,
        <>
          Built a PySpark pipeline that quarantines invalid records instead of failing the batch, with schema versioning
          and field-level validation across <strong>30M+ records per month</strong>.
        </>,
      ],
    },
  ] as ResumeGroup[],
  projects: [
    {
      title: 'Switchyard',
      to: '/projects/switchyard',
      stack: 'Go, vLLM, Prometheus',
      year: '2026',
      text: (
        <>
          Built a Go load balancer for LLM inference that sends each request to the vLLM replica most likely to have its
          prompt prefix cached. Versus round-robin on 4 replicas, it cut{' '}
          <strong>median time to first token from 3.9 s to 241 ms</strong>.
        </>
      ),
    },
    {
      title: 'Roundhouse',
      to: '/projects/roundhouse',
      stack: 'Go, Firecracker, KVM',
      year: '2026',
      text: (
        <>
          Built a Go service that runs untrusted agent code in Firecracker microVMs, each jailed with its own
          namespaces, cgroup, and network policy. Snapshot restore cuts{' '}
          <strong>sandbox startup from 730 ms to 108 ms</strong>, and one host holds 1,000 idle sandboxes.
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
          Contributed JsonValid, a JSON Schema validator for LLM outputs, to Giskard’s evaluation library, released in{' '}
          <strong>v3.0.0</strong>.
        </>
      ),
    },
  ],
  skills: [
    { label: 'Languages', value: 'Python, TypeScript, Java, Go, SQL' },
    {
      label: 'AI & Data',
      value: 'Bedrock, vLLM, RAG, BM25/kNN retrieval, OpenSearch, Guardrails, PySpark, Postgres, Redis',
    },
    {
      label: 'Cloud & Application',
      value: 'Step Functions, Lambda, DynamoDB, S3, SQS/SNS, EventBridge, CDK, Docker, React, FastAPI',
    },
  ],
  education: [
    { school: 'Indiana University Bloomington', degree: 'M.S. in Data Science', period: 'Jan 2021 – Jul 2022' },
  ],
};
