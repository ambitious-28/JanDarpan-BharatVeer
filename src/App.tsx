import { TopNavbar } from './components/TopNavbar';
import { Navigate, Route, Routes } from 'react-router-dom';
import { HeroSearch } from './components/HeroSearch';
import { MetricsPanel } from './components/MetricsPanel';
import { PoliticalNewsFeed } from './components/PoliticalNewsFeed';
import { TrendingIssues } from './components/TrendingIssues';
import { YouTubeVideoGrid } from './components/YouTubeVideoGrid';
import { AIInsightCards } from './components/AIInsightCards';
import { ClosingSection } from './components/ClosingSection';
import { HeatmapsCommandCenter } from './components/heatmaps/HeatmapsCommandCenter';
import { EventImpactAnalysisPage } from './components/event-impact/EventImpactAnalysisPage';
import { FieldFeedbackIntelligencePage } from './components/field-feedback/FieldFeedbackIntelligencePage';
import { SentimentTrendsPage } from './components/SentimentTrendsPage';
import { ConstituencyDashboardPage } from './pages/ConstituencyDashboard';
import { AIAvatarPage } from './components/ai-avatar/AIAvatarPage';
import { LiveKitProvider } from './contexts/LiveKitContext';
import { FloatingAvatar } from './components/ai-avatar/FloatingAvatar';
import { AIInsightsPage } from './components/AIInsightsPage';
import { LanguageProvider } from './i18n/LanguageContext';
import { VoterSessionProvider } from './voting/contexts/VoterSessionContext';
import { ProtectedRoute } from './voting/components/ProtectedRoute';
import { PollsFeedPage } from './voting/pages/voter/PollsFeedPage';
import { PollDetailPage } from './voting/pages/voter/PollDetailPage';
import { VoterAuthPage } from './voting/pages/voter/VoterAuthPage';
import { VoterDashboardPage } from './voting/pages/voter/VoterDashboardPage';
import { ModeratorApplyPage } from './voting/pages/moderator/ModeratorApplyPage';
import { ModeratorLoginPage } from './voting/pages/moderator/ModeratorLoginPage';
import { ModeratorAcceptInvitePage } from './voting/pages/moderator/ModeratorAcceptInvitePage';
import { ModeratorDashboardPage } from './voting/pages/moderator/ModeratorDashboardPage';
import { PollCreatePage } from './voting/pages/moderator/PollCreatePage';
import { PollManagePage } from './voting/pages/moderator/PollManagePage';
import { AdminLoginPage } from './voting/pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './voting/pages/admin/AdminDashboardPage';
import { AdminModeratorsPage } from './voting/pages/admin/AdminModeratorsPage';
import { AdminApplicationsPage } from './voting/pages/admin/AdminApplicationsPage';
import { AdminPollsPage } from './voting/pages/admin/AdminPollsPage';
import { AdminAuditLogPage } from './voting/pages/admin/AdminAuditLogPage';

const HomePage = () => (
  <>
    <HeroSearch />
    <MetricsPanel />

    <section className="mx-auto w-full max-w-[1400px] px-4 py-2 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-3">
        <PoliticalNewsFeed />
        <TrendingIssues />
      </div>
    </section>

    <YouTubeVideoGrid limit={9} />

    <AIInsightCards />
    <ClosingSection />
  </>
);

function App() {
  return (
    <LanguageProvider>
    <LiveKitProvider>
    <VoterSessionProvider>
      <div className="flex min-h-screen flex-col bg-[var(--gov-bg)]">
        <TopNavbar />

        <main className="flex flex-1 flex-col">
          <Routes>
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<HomePage />} />
            <Route
              path="/event-impact"
              element={<EventImpactAnalysisPage />}
            />
            <Route
              path="/heatmaps"
              element={<HeatmapsCommandCenter />}
            />
            <Route
              path="/ai-insights"
              element={
                <AIInsightsPage />
              }
            />
            <Route
              path="/field-feedback"
              element={<FieldFeedbackIntelligencePage />}
            />
            <Route
              path="/sentiment-intelligence"
              element={<SentimentTrendsPage />}
            />
            <Route
              path="/constituency-dashboard"
              element={<ConstituencyDashboardPage />}
            />
            <Route
              path="/ai-advisor"
              element={<AIAvatarPage />}
            />
            <Route path="/polls" element={<PollsFeedPage />} />
            <Route path="/polls/:id" element={<PollDetailPage />} />
            <Route path="/polls/verify" element={<VoterAuthPage />} />
            <Route
              path="/polls/me"
              element={(
                <ProtectedRoute role="voter">
                  <VoterDashboardPage />
                </ProtectedRoute>
              )}
            />
            <Route path="/moderator/apply" element={<ModeratorApplyPage />} />
            <Route path="/moderator/login" element={<ModeratorLoginPage />} />
            <Route path="/moderator/accept-invite" element={<ModeratorAcceptInvitePage />} />
            <Route
              path="/moderator"
              element={(
                <ProtectedRoute role="moderator">
                  <ModeratorDashboardPage />
                </ProtectedRoute>
              )}
            />
            <Route
              path="/moderator/polls/new"
              element={(
                <ProtectedRoute role="moderator">
                  <PollCreatePage />
                </ProtectedRoute>
              )}
            />
            <Route
              path="/moderator/polls/:id"
              element={(
                <ProtectedRoute role="moderator">
                  <PollManagePage />
                </ProtectedRoute>
              )}
            />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route
              path="/admin"
              element={(
                <ProtectedRoute role="admin">
                  <AdminDashboardPage />
                </ProtectedRoute>
              )}
            />
            <Route
              path="/admin/moderators"
              element={(
                <ProtectedRoute role="admin">
                  <AdminModeratorsPage />
                </ProtectedRoute>
              )}
            />
            <Route
              path="/admin/applications"
              element={(
                <ProtectedRoute role="admin">
                  <AdminApplicationsPage />
                </ProtectedRoute>
              )}
            />
            <Route
              path="/admin/polls"
              element={(
                <ProtectedRoute role="admin">
                  <AdminPollsPage />
                </ProtectedRoute>
              )}
            />
            <Route
              path="/admin/audit"
              element={(
                <ProtectedRoute role="admin">
                  <AdminAuditLogPage />
                </ProtectedRoute>
              )}
            />
            <Route
              path="/sentiment-trends"
              element={<Navigate to="/sentiment-intelligence" replace />}
            />
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        </main>

        <FloatingAvatar />
      </div>
    </VoterSessionProvider>
    </LiveKitProvider>
    </LanguageProvider>
  );
}

export default App;
