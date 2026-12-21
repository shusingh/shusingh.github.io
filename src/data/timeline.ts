/*
 * The engineering timeline's professional milestones that frontmatter cannot supply, and what each
 * entry's date actually means. Essay, project, contribution and case-study events are derived by the site from
 * frontmatter; this module only adds to them and qualifies them.
 *
 * WHAT THE FRONTMATTER DATES MEAN (as far as the sources show)
 *
 * Essays (content/writing): `date` is a calendar day the site shows as the essay's date. Treat it as the
 * published date.
 *
 * Case studies (content/work): `date` is a calendar day, labelled "Published" on the page
 * (src/pages/Work/constants.ts). No article and no résumé bullet states when the
 * work itself happened, so it must not be shown as a work period. Repository history shows:
 *   - maverick-iq, 2026-09-27: changed from 2026-05-15 in the commit that rewrote the article to match the new
 *     résumé, so it is the date of the current revision.
 *   - eu-dsa-pipeline, 2026-05-15: the day the article was added to the site.
 *   - disco-ta, 2025-03-01, and zero-touch, 2025-08-01: both articles were added on 2026-05-15 and the earlier site
 *     had no case studies, so these two are not the day they appeared on this site. Both are the first of a month.
 *     They may be approximate dates for the work or for an earlier write-up; no source says which.
 *     TODO: confirm these two dates before labelling them "Published".
 * The home page also labels the featured case studies as spanning 2024 to 2026 (hard-coded, not tied to any
 * one study); no source puts any case study in 2024.
 *
 * Projects (content/projects), `year`: a bare number, labelled only "Year" on the site. No source defines it.
 *   - Contributions (kind "contribution"): all five say 2026. Each article's "Status" section (heading id
 *     "status") gives the PR state with a date: giskard-oss "Merged on May 18, 2026"; posthog-code "Merged on
 *     May 18, 2026"; dify "Open as of May 18, 2026"; agent-framework "Open as of May 19, 2026"; markitdown "Open as
 *     of submission" (no date). The year agrees with those dates. No source gives the day a PR was opened, so the
 *     year is not provably the PR's opening date. Show the year only; a day is known only for the two merges.
 *   - Personal projects: no article states when a project was built, started or released. chill-pixel says 2025
 *     although its page was added to the site in 2026, so `year` is not the page's publication year. It is most
 *     likely the year of the build, but that is unstated. The résumé's years for Agent Replay, Michi and Giskard
 *     (2026) agree with frontmatter.
 *
 * Projects, `status`:
 *   - Contributions: "merged" or "open" is the PR state. For the three open PRs that state is as of May 2026 (or
 *     "as of submission") and may be out of date now; it is not a dated event.
 *   - Personal projects: "released", "active" or "wip". No source defines these, and "released" carries no date.
 *
 * RELEASES: none has a genuine release date, so `releases` is empty.
 *   - giskard-oss: the frontmatter says JsonValid "shipped in v3.0.0", but no source gives the v3.0.0 release
 *     date. May 18, 2026 is the merge date, not a release date.
 *   - waymark: "published on PyPI", with GitHub Releases and Trusted Publishing described, but no date.
 *   - jotdown: links to its latest GitHub release, with no date.
 *   - Every other "released" project: status only, no date.
 */
import type { EntryId, TimelineMilestone } from './types';

/*
 * Roles and education, from the résumé (Shubham_Resume.pdf, checked against its text layer) and the About page.
 * The two roles are listed as the résumé lists them. The sources do not call the change a promotion, so neither
 * does this data. Neither source ties a résumé project to a role, so no role carries project detail.
 * Omitted: the résumé lists no other employer, internship or degree, and the Now page has no dated milestone.
 */
export const milestones: TimelineMilestone[] = [
  {
    id: 'education:iu-ms-data-science',
    date: '2021-01',
    end: '2022-07',
    dateKind: 'period',
    category: 'education',
    title: 'M.S. in Data Science, Indiana University Bloomington',
    link: { resume: 'education' },
    source: 'Shubham_Resume.pdf: Education (Jan 2021 to Jul 2022); about page: The facts, Education',
  },
  {
    id: 'role:amazon-sde-i',
    date: '2022-08',
    end: '2025-10',
    dateKind: 'period',
    category: 'role',
    title: 'SDE I, Amazon',
    detail: 'Seattle, WA',
    link: { resume: 'experience' },
    source: 'Shubham_Resume.pdf: Experience (SDE I, Aug 2022 to Oct 2025); about page: "at Amazon since August 2022"',
  },
  {
    id: 'role:amazon-sde-ii',
    date: '2025-10',
    end: 'present',
    dateKind: 'period',
    category: 'role',
    title: 'SDE II, Amazon',
    detail: 'Seattle, WA',
    link: { resume: 'experience' },
    source: 'Shubham_Resume.pdf: Experience (SDE II, Oct 2025 to Present); about page: "SDE II since October 2025"',
  },
];

/*
 * Work periods of the case studies: none is stated, so this is empty. Each case study matches a résumé group,
 * and no résumé group or bullet carries a date (only the employer and the roles do):
 *   - work:maverick-iq is the "ComplianceIQ: Agentic AI Platform" group (same name, 5 partner teams, 3 junior
 *     engineers, ~50 to ~5 escalated tickets a month).
 *   - work:zero-touch is the first "Regulatory Control Launch Platform" bullet (UI design, HLD and LLD, 2,000+
 *     launches a year, 20+ weeks to under 2 days).
 *   - work:disco-ta is the second and third bullets of the same group (Pre-Launch Testing platform against ~10
 *     downstream systems; Step Functions orchestrator replacing Lambda chains, 8% to under 1% failure rate).
 *   - work:eu-dsa-pipeline is the "Compliance Data Pipeline" group (PySpark, quarantining invalid records, 30M+
 *     records a month, 27 data streams migrated in one week).
 * The articles give durations (the migration took "a single week") but no calendar dates for the work. The About
 * page gives an order only: "These days I lead ComplianceIQ" and "Before that I shipped" the control launch
 * platform, its pre-launch testing orchestrator and the compliance data pipeline. That order is not a period.
 */
export const caseStudyPeriods: Partial<Record<EntryId, { start: string; end?: string; source: string }>> = {};

/* Genuine release dates of projects: none in the sources (see RELEASES above). */
export const releases: { id: EntryId; date: string; source: string }[] = [];
