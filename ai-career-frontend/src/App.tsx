import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Navbar from "./components/navbar";
import Footer from "./components/footer";
import { useAppData } from "./context/AppContext";
import Loading from "./components/loading";
import PublicRoutes from "./components/PublicRoutes";
import ProtectedRoutes from "./components/ProtectedRoutes";

const Home = lazy(() => import("./pages/Home"));
const Login = lazy(() => import("./pages/Login"));
const DashboardPage = lazy(() => import("./pages/Dashboard"));
const Account = lazy(() => import("./pages/Account"));
const AnalysePage = lazy(() => import("./pages/Analyse"));
const JobMatcherPage = lazy(() => import("./pages/JobMatcher"));
const InterviewPrep = lazy(() => import("./pages/Interview"));
const BuildResumePage = lazy(() => import("./pages/BuildResume"));
const CoverLetterPage = lazy(() => import("./pages/CoverLetter"));
const HistoryPage = lazy(() => import("./pages/History"));
const TrackerPage = lazy(() => import("./pages/Tracker"));
const PrivacyPage = lazy(() =>
  import("./pages/Legal").then((m) => ({ default: m.PrivacyPage }))
);
const TermsPage = lazy(() =>
  import("./pages/Legal").then((m) => ({ default: m.TermsPage }))
);
const ContactPage = lazy(() =>
  import("./pages/Legal").then((m) => ({ default: m.ContactPage }))
);

const App = () => {
  const { loading } = useAppData();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-page">
        <Loading />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-page">
        <Navbar />
        <main className="flex-1 flex flex-col">
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route element={<PublicRoutes />}>
                <Route path="/login" element={<Login initialMode="login" />} />
                <Route path="/signup" element={<Login initialMode="signup" />} />
              </Route>
              <Route element={<ProtectedRoutes />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/account" element={<Account />} />
                <Route path="/analyse" element={<AnalysePage />} />
                <Route path="/jobmatcher" element={<JobMatcherPage />} />
                <Route path="/interviewprep" element={<InterviewPrep />} />
                <Route path="/resumebuilder" element={<BuildResumePage />} />
                <Route path="/coverletter" element={<CoverLetterPage />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/tracker" element={<TrackerPage />} />
              </Route>
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
};

export default App;
