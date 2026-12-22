export const HOME = {
  role: 'Software Engineer II at Amazon · Seattle',
  intro:
    'I lead a team building AI tools for regulatory compliance. My open source projects speed up model inference and give AI agents isolated environments to run code.',
  now: [
    {
      label: 'Building',
      value: 'ComplianceIQ helps risk managers configure launches with human approval at every change.',
    },
    { label: 'Testing', value: 'How much time can a model save by reusing a prompt it has already seen?' },
    { label: 'Writing', value: 'What four queues on one GPU taught me about scheduling inference requests.' },
    {
      label: 'Outside work',
      value: 'Street photography with a Fujifilm X100VI, early mornings at the gym and Taoist philosophy.',
    },
  ],
};

/** Short labels for the home page, with context and links on the profile page. */
export const outcomes = [
  {
    slug: 'maverick-iq',
    metric: '90%',
    label: 'Fewer escalations',
    detail: 'I led three engineers building ComplianceIQ for five teams. Monthly escalations fell from about 50 to 5.',
  },
  {
    slug: 'eu-dsa-pipeline',
    metric: '30M+',
    label: 'Records per month',
    detail: 'I built a PySpark pipeline that isolates invalid records so EU transparency reporting can continue.',
  },
  {
    slug: 'zero-touch',
    metric: '2,000+',
    label: 'Launches per year',
    detail: 'I owned the frontend for a regulatory platform that cut launch time from over 20 weeks to under two days.',
  },
  {
    slug: 'disco-ta',
    metric: '<1%',
    label: 'Workflow failures',
    detail:
      'I replaced chained functions with parallel tests in Step Functions. The failure rate fell from 8% to under 1%.',
  },
];
