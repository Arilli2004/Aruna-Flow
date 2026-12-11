import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { PublicLayout } from './components/layout/PublicLayout';
import { HomePage } from './pages/public/HomePage';
import { ProblemPage } from './pages/public/ProblemPage';
import { InnovationPage } from './pages/public/InnovationPage';
import { HowItWorksPage } from './pages/public/HowItWorksPage';
import { TechnologyPage } from './pages/public/TechnologyPage';
import { SafetyPage } from './pages/public/SafetyPage';
import { RoadmapPage } from './pages/public/RoadmapPage';
import { ProposalPage } from './pages/public/ProposalPage';
import { ResearchPage } from './pages/public/ResearchPage';
import { ContactPage } from './pages/public/ContactPage';
import { NotFoundPage } from './pages/public/NotFoundPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { GateVerificationPage } from './pages/admin/GateVerificationPage';
import { DevoteeLoginPage } from './pages/devotee/DevoteeLoginPage';
import { DevoteePortalPage } from './pages/devotee/DevoteePortalPage';
import { SimulationLabPage } from './pages/simulation/SimulationLabPage';

export function AppRoutes() {
  return (
    <PublicLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/problem" element={<ProblemPage />} />
        <Route path="/innovation" element={<InnovationPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/technology" element={<TechnologyPage />} />
        <Route path="/safety" element={<SafetyPage />} />
        <Route path="/roadmap" element={<RoadmapPage />} />
        <Route path="/proposal" element={<ProposalPage />} />
        <Route path="/research" element={<ResearchPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin/verification" element={<GateVerificationPage />} />
        <Route path="/devotee" element={<DevoteePortalPage />} />
        <Route path="/devotee/login" element={<DevoteeLoginPage />} />
        <Route path="/simulation" element={<SimulationLabPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </PublicLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <LanguageProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </LanguageProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
