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
const Account = lazy(() => import("./pages/Account"));
const AnalysePage = lazy(() => import("./pages/Analyse"));
const JobMatcherPage = lazy(() => import("./pages/JobMatcher"));
const InterviewPrep = lazy(() => import("./pages/Interview"));
const BuildResumePage = lazy(() => import("./pages/BuildResume"));
const CoverLetterPage = lazy(() => import("./pages/CoverLetter"));
const HistoryPage = lazy(() => import("./pages/History"));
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
    return <Loading />;
  }

  return (
    <BrowserRouter>
      <Navbar />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route element={<PublicRoutes />}>
            <Route path="/login" element={<Login />} />
          </Route>
          <Route element={<ProtectedRoutes />}>
            <Route path="/account" element={<Account />} />
            <Route path="/analyse" element={<AnalysePage />} />
            <Route path="/jobmatcher" element={<JobMatcherPage />} />
            <Route path="/interviewprep" element={<InterviewPrep />} />
            <Route path="/resumebuilder" element={<BuildResumePage />} />
            <Route path="/coverletter" element={<CoverLetterPage />} />
            <Route path="/history" element={<HistoryPage />} />
          </Route>
        </Routes>
      </Suspense>
      <Footer />
    </BrowserRouter>
  );
};

export default App;
