import { AppProvider, useApp } from './AppContext';
import { Layout } from './components/Layout';
import { ToastViewport } from './components/ToastViewport';
import { AuthPage } from './pages/AuthPage';
import { CalendarPage } from './pages/CalendarPage';
import { DashboardPage } from './pages/DashboardPage';
import { EventsPage } from './pages/EventsPage';
import { InvitationsPage } from './pages/InvitationsPage';
import { JoinEventsPage } from './pages/JoinEventsPage';
import { ReportsPage } from './pages/ReportsPage';
import { TasksPage } from './pages/TasksPage';
import { LoaderCircle } from 'lucide-react';

function AppContent() {
  const { user, booting, page } = useApp();

  if (booting) {
    return (
      <div className="boot-screen">
        <div className="boot-spinner"><LoaderCircle size={30} /></div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthPage />
        <ToastViewport />
      </>
    );
  }

  return (
    <>
      <Layout>
        {page === 'dashboard' ? <DashboardPage /> : null}
        {page === 'calendar' ? <CalendarPage /> : null}
        {page === 'tasks' ? <TasksPage /> : null}
        {page === 'events' ? <EventsPage /> : null}
        {page === 'join-events' ? <JoinEventsPage /> : null}
        {page === 'invitations' ? <InvitationsPage /> : null}
        {page === 'reports' ? <ReportsPage /> : null}
      </Layout>
      <ToastViewport />
    </>
  );
}

export default function App() {
  return <AppContent />;
}
