import { Route, Routes } from 'react-router-dom';

import { SiteLayout } from '@/components/Layout/SiteLayout';
import { AboutPage } from '@/pages/AboutPage';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { NowPage } from '@/pages/NowPage';
import { ProjectDetailPage } from '@/pages/ProjectDetailPage';
import { ArchivePage } from '@/pages/ArchivePage';
import { WorkDetailPage } from '@/pages/WorkDetailPage';
import { WorkIndexPage } from '@/pages/WorkIndexPage';
import { WritingDetailPage } from '@/pages/WritingDetailPage';

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="work" element={<WorkIndexPage />} />
        <Route path="work/:slug" element={<WorkDetailPage />} />
        <Route path="projects" element={<ArchivePage key="projects" section="projects" />} />
        <Route path="projects/:slug" element={<ProjectDetailPage />} />
        <Route path="writing" element={<ArchivePage key="writing" section="writing" />} />
        <Route path="writing/:slug" element={<WritingDetailPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="now" element={<NowPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
