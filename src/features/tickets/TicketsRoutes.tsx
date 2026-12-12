import { Route, Routes } from 'react-router-dom';
import { NotFoundPage } from '@/pages/ErrorPages';
import { TicketDetailPage } from './TicketDetailPage';
import { TicketsPage } from './TicketsPage';

/** Mounted at `/tickets/*`: list, and `/tickets/:id` detail. */
export const TicketsRoutes = () => (
  <Routes>
    <Route index element={<TicketsPage />} />
    <Route path=":id" element={<TicketDetailPage />} />
    <Route path="*" element={<NotFoundPage />} />
  </Routes>
);
