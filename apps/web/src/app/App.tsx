import { lazy, Suspense } from 'react'
import { Link, Route, Routes } from 'react-router'
import { RequireSession } from '../pages/auth/RequireSession'
import { NetworkStatus } from './NetworkStatus'

const ComponentShowcase = import.meta.env.DEV ? lazy(() => import('../dev/ComponentShowcase')) : null

const OnboardingPage=lazy(()=>import('../pages/onboarding/OnboardingPage').then(m=>({default:m.OnboardingPage})))
const LaunchPage=lazy(()=>import('../pages/first-flow/FirstFlow').then(m=>({default:m.LaunchPage})))
const AuthPage=lazy(()=>import('../pages/first-flow/FirstFlow').then(m=>({default:m.AuthPage})))
const ProfileSetupPage=lazy(()=>import('../pages/first-flow/FirstFlow').then(m=>({default:m.ProfileSetupPage})))
const AnalysisPage=lazy(()=>import('../pages/first-flow/FirstFlow').then(m=>({default:m.AnalysisPage})))
const PasswordResetPage=lazy(()=>import('../pages/auth/PasswordReset').then(m=>({default:m.PasswordResetPage})))
const DashboardHome=lazy(()=>import('../pages/home/Home').then(m=>({default:m.DashboardHome})))
const DailyBriefPage=lazy(()=>import('../pages/home/Home').then(m=>({default:m.DailyBriefPage})))
const NotificationSettingsPage=lazy(()=>import('../pages/profile/Preferences').then(m=>({default:m.NotificationSettingsPage})))
const LanguageSettingsPage=lazy(()=>import('../pages/profile/Preferences').then(m=>({default:m.LanguageSettingsPage})))
const ProfilePage=lazy(()=>import('../pages/profile/Profile').then(m=>({default:m.ProfilePage})))
const ParametersPage=lazy(()=>import('../pages/profile/Profile').then(m=>({default:m.ParametersPage})))
const ProfileInfoPage=lazy(()=>import('../pages/profile/Profile').then(m=>({default:m.ProfileInfoPage})))
const MarketPage=lazy(()=>import('../pages/market/Market').then(m=>({default:m.MarketPage})))
const InstrumentPage=lazy(()=>import('../pages/market/Market').then(m=>({default:m.InstrumentPage})))
const PortfoliosPage=lazy(()=>import('../pages/portfolio/Portfolio').then(m=>({default:m.PortfoliosPage})))
const PortfolioPage=lazy(()=>import('../pages/portfolio/Portfolio').then(m=>({default:m.PortfolioPage})))
const OptimizePage=lazy(()=>import('../pages/portfolio/Portfolio').then(m=>({default:m.OptimizePage})))
const OptimizationResultPage=lazy(()=>import('../pages/portfolio/Portfolio').then(m=>({default:m.OptimizationResultPage})))
const PortfolioHistoryPage=lazy(()=>import('../pages/portfolio/Observation').then(m=>({default:m.PortfolioHistoryPage})))
const PortfolioVersionPage=lazy(()=>import('../pages/portfolio/Observation').then(m=>({default:m.PortfolioVersionPage})))
const ObservationPage=lazy(()=>import('../pages/portfolio/Observation').then(m=>({default:m.ObservationPage})))
const ConfigureAnalysisPage=lazy(()=>import('../pages/analysis/ConfigureAnalysis').then(m=>({default:m.ConfigureAnalysisPage})))
const AlternativesPage=lazy(()=>import('../pages/analysis/Alternatives').then(m=>({default:m.AlternativesPage})))
const HistoryPage=lazy(()=>import('../pages/history/History').then(m=>({default:m.HistoryPage})))
const HistoryDetailPage=lazy(()=>import('../pages/history/History').then(m=>({default:m.HistoryDetailPage})))
const EvidencePage=lazy(()=>import('../pages/evidence/Evidence').then(m=>({default:m.EvidencePage})))
const ReportSetupPage=lazy(()=>import('../pages/evidence/Evidence').then(m=>({default:m.ReportSetupPage})))
const ReportPreviewPage=lazy(()=>import('../pages/evidence/Evidence').then(m=>({default:m.ReportPreviewPage})))
const ReportPage=lazy(()=>import('../pages/evidence/Evidence').then(m=>({default:m.ReportPage})))
const MethodologyPage=lazy(()=>import('../pages/evidence/Methodology').then(m=>({default:m.MethodologyPage})))
const ImportPage=lazy(()=>import('../pages/integrations/Integrations').then(m=>({default:m.ImportPage})))
const PaperPage=lazy(()=>import('../pages/integrations/Integrations').then(m=>({default:m.PaperPage})))
const EventsPage=lazy(()=>import('../pages/events/Events').then(m=>({default:m.EventsPage})))
export function App() {
 return <><NetworkStatus/><Suspense fallback={<main className="shell" role="status">Загрузка экрана…</main>}><Routes>
  {ComponentShowcase && <Route path="/dev/components" element={<ComponentShowcase />} />}
  <Route path="/" element={<LaunchPage/>}/><Route path="/onboarding" element={<OnboardingPage/>}/><Route path="/auth" element={<AuthPage/>}/><Route path="/auth/reset" element={<PasswordResetPage/>}/><Route path="/profile/terms" element={<ProfileInfoPage section="terms"/>}/><Route path="/profile/privacy" element={<ProfileInfoPage section="privacy"/>}/><Route element={<RequireSession/>}>
  <Route path="/profile/setup" element={<ProfileSetupPage/>}/><Route path="/profile" element={<ProfilePage/>}/><Route path="/profile/parameters" element={<ParametersPage/>}/><Route path="/profile/notifications" element={<NotificationSettingsPage/>}/><Route path="/profile/language" element={<LanguageSettingsPage/>}/><Route path="/profile/:view" element={<ProfileInfoPage/>}/><Route path="/home" element={<DashboardHome/>}/><Route path="/brief" element={<DailyBriefPage/>}/>
  <Route path="/analysis/new" element={<ConfigureAnalysisPage/>}/><Route path="/analysis/:id" element={<AnalysisPage/>}/><Route path="/analysis/:id/alternatives" element={<AlternativesPage/>}/><Route path="/analysis/:id/details/:view" element={<EvidencePage/>}/><Route path="/analysis/:id/report" element={<ReportSetupPage/>}/><Route path="/reports/preview/:id" element={<ReportPreviewPage/>}/><Route path="/reports/:id" element={<ReportPage/>}/><Route path="/methodology/:view" element={<MethodologyPage/>}/>
  <Route path="/market" element={<MarketPage/>}/><Route path="/market/:ticker" element={<InstrumentPage/>}/><Route path="/portfolios" element={<PortfoliosPage/>}/><Route path="/portfolios/:id" element={<PortfolioPage/>}/><Route path="/portfolios/:id/versions/:versionId" element={<PortfolioVersionPage/>}/><Route path="/portfolios/:id/history" element={<PortfolioHistoryPage/>}/><Route path="/portfolios/:id/observation" element={<ObservationPage/>}/><Route path="/portfolios/:id/optimize" element={<OptimizePage/>}/><Route path="/portfolios/:id/optimize/:runId" element={<OptimizationResultPage/>}/><Route path="/integrations/import" element={<ImportPage/>}/><Route path="/integrations/paper" element={<PaperPage/>}/><Route path="/history" element={<HistoryPage/>}/><Route path="/history/:id" element={<HistoryDetailPage/>}/><Route path="/events" element={<EventsPage/>}/></Route>
  <Route path="*" element={<main className="flow"><h1>Страница не найдена</h1><p className="flow-muted">Проверьте адрес или вернитесь на главный экран.</p><Link className="flow-primary dashboard-action" to="/home">На главный экран</Link></main>}/>
 </Routes></Suspense></>
}
