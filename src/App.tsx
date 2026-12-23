import { Fragment, lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';

import { SiteLayout } from '@/components/Layout/SiteLayout';
import { AboutPage } from '@/pages/About/AboutPage';
import { HomePage } from '@/pages/Home/HomePage';
import { LabPage } from '@/pages/Lab/LabPage';
import { NotFoundPage } from '@/pages/NotFound/NotFoundPage';
import { NowPage } from '@/pages/Now/NowPage';
import { ResumePage } from '@/pages/Resume/ResumePage';
// Global styles for the pond stills and miniatures, after every component's own styles so they win ties.
import '@/styles/stills.css';

// Fetch these pages on first navigation.
const OverviewPage = lazy(() => import('@/pages/Overview/OverviewPage').then((m) => ({ default: m.OverviewPage })));
const WorkIndexPage = lazy(() => import('@/pages/Work/WorkIndexPage').then((m) => ({ default: m.WorkIndexPage })));
const WorkDetailPage = lazy(() => import('@/pages/Work/WorkDetailPage').then((m) => ({ default: m.WorkDetailPage })));
const ProjectsIndexPage = lazy(() =>
  import('@/pages/Projects/ProjectsIndexPage').then((m) => ({ default: m.ProjectsIndexPage }))
);
const ProjectDetailPage = lazy(() =>
  import('@/pages/Projects/ProjectDetailPage').then((m) => ({ default: m.ProjectDetailPage }))
);
const WritingIndexPage = lazy(() =>
  import('@/pages/Writing/WritingIndexPage').then((m) => ({ default: m.WritingIndexPage }))
);
const WritingDetailPage = lazy(() =>
  import('@/pages/Writing/WritingDetailPage').then((m) => ({ default: m.WritingDetailPage }))
);
const TopicsPage = lazy(() => import('@/features/discovery/TopicsPage').then((m) => ({ default: m.TopicsPage })));
const TopicPage = lazy(() => import('@/features/discovery/TopicPage').then((m) => ({ default: m.TopicPage })));
const SavedPage = lazy(() => import('@/features/saved/SavedPage').then((m) => ({ default: m.SavedPage })));

const loading = (
  <main className="container" role="status">
    Loading…
  </main>
);

/** `overStatic`: this replaces a static copy of the same page, which stays in use until the page's own code is here. */
export function App({ overStatic = false }: { overStatic?: boolean }) {
  const Boundary = overStatic ? Fragment : Suspense;
  return (
    <Boundary {...(overStatic ? {} : { fallback: loading })}>
      <Routes>
        {/* The lab page tunes the particle field on its own; development server only. */}
        {import.meta.env.DEV ? <Route path="/lab" element={<LabPage />} /> : null}
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          <Route path="work" element={<WorkIndexPage />} />
          <Route path="work/:slug" element={<WorkDetailPage />} />
          <Route path="projects" element={<ProjectsIndexPage />} />
          <Route path="projects/:slug" element={<ProjectDetailPage />} />
          <Route path="writing" element={<WritingIndexPage />} />
          <Route path="writing/:slug" element={<WritingDetailPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="now" element={<NowPage />} />
          <Route path="overview" element={<OverviewPage />} />
          <Route path="resume" element={<ResumePage />} />
          <Route path="topics" element={<TopicsPage />} />
          <Route path="topics/:slug" element={<TopicPage />} />
          <Route path="saved" element={<SavedPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Boundary>
  );
}
