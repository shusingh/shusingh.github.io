import { lazy, Suspense, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';

import { SiteLayout } from '@/components/Layout/SiteLayout';
import { AboutPage } from '@/pages/About/AboutPage';
import { HomePage } from '@/pages/Home/HomePage';
import { LabPage } from '@/pages/Lab/LabPage';
import { NotFoundPage } from '@/pages/NotFound/NotFoundPage';
import { NowPage } from '@/pages/Now/NowPage';
import { ProjectDetailPage } from '@/pages/Projects/ProjectDetailPage';
import { ProjectsIndexPage } from '@/pages/Projects/ProjectsIndexPage';
import { ResumePage } from '@/pages/Resume/ResumePage';
import { WorkDetailPage } from '@/pages/Work/WorkDetailPage';
import { WorkIndexPage } from '@/pages/Work/WorkIndexPage';
import { WritingDetailPage } from '@/pages/Writing/WritingDetailPage';
import { WritingIndexPage } from '@/pages/Writing/WritingIndexPage';
// Global styles for the pond stills and miniatures, after every component's own styles so they win ties.
import '@/styles/stills.css';
// The pointer grains: one inert SVG layer that follows a fine pointer (src/effects/fireflies.ts).
import '@/effects/fireflies';

// Pages the home page never needs load on first visit to them.
const TopicsPage = lazy(() => import('@/features/discovery/TopicsPage').then((m) => ({ default: m.TopicsPage })));
const TopicPage = lazy(() => import('@/features/discovery/TopicPage').then((m) => ({ default: m.TopicPage })));
const SavedPage = lazy(() => import('@/features/saved/SavedPage').then((m) => ({ default: m.SavedPage })));
const later = (page: ReactNode) => <Suspense fallback={null}>{page}</Suspense>;

export function App() {
  return (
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
        <Route path="resume" element={<ResumePage />} />
        <Route path="topics" element={later(<TopicsPage />)} />
        <Route path="topics/:slug" element={later(<TopicPage />)} />
        <Route path="saved" element={later(<SavedPage />)} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
