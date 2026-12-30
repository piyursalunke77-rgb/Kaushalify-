import React from 'react';
import { AppProvider, useAppStore } from './store/useAppStore';
import { ToastContainer } from './components/layout/ToastContainer';
import { LandingPage } from './pages/LandingPage';
import { AboutPage } from './pages/AboutPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { StudentDashboard } from './pages/StudentDashboard';
import { StudentProfilePage } from './pages/StudentProfilePage';
import { SkillAssessmentPage } from './pages/SkillAssessmentPage';
import { ProjectsCertsPage } from './pages/ProjectsCertsPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { JobDetailsPage } from './pages/JobDetailsPage';
import { StudentApplicationsPage } from './pages/StudentApplicationsPage';
import { RecruiterDashboard } from './pages/RecruiterDashboard';
import { ManageJobsPage } from './pages/ManageJobsPage';
import { BlindCandidatesPage } from './pages/BlindCandidatesPage';
import { CandidateComparisonPage } from './pages/CandidateComparisonPage';
import { ShortlistManagementPage } from './pages/ShortlistManagementPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { AnalyticsReportsPage } from './pages/AnalyticsReportsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SettingsPage } from './pages/SettingsPage';

const AppRouter: React.FC = () => {
  const { route } = useAppStore();

  switch (route) {
    case 'landing':
      return <LandingPage />;
    case 'about':
      return <AboutPage />;
    case 'how-it-works':
      return <HowItWorksPage />;
    case 'login':
      return <LoginPage />;
    case 'register':
      return <RegisterPage />;
    case 'opportunities':
      return <OpportunitiesPage />;
    case 'job-details':
      return <JobDetailsPage />;
    case 'student-dashboard':
      return <StudentDashboard />;
    case 'student-profile':
      return <StudentProfilePage />;
    case 'skill-assessment':
      return <SkillAssessmentPage />;
    case 'projects-certs':
      return <ProjectsCertsPage />;
    case 'student-applications':
      return <StudentApplicationsPage />;
    case 'recruiter-dashboard':
      return <RecruiterDashboard />;
    case 'manage-jobs':
      return <ManageJobsPage />;
    case 'blind-candidates':
      return <BlindCandidatesPage />;
    case 'candidate-comparison':
      return <CandidateComparisonPage />;
    case 'shortlist-management':
      return <ShortlistManagementPage />;
    case 'admin-dashboard':
      return <AdminDashboard />;
    case 'analytics-reports':
      return <AnalyticsReportsPage />;
    case 'notifications':
      return <NotificationsPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <LandingPage />;
  }
};

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
      <ToastContainer />
    </AppProvider>
  );
}
