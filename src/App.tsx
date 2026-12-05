// ============================================================
// FILE: src/App.tsx
// ============================================================
import React, { Suspense, lazy, useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Navigate,
  Route,
  useLocation,
} from "react-router-dom";

import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { PageTransitionIndicator } from "./components/PageTransitionIndicator";
import OnlineProtectedRoute from "./components/OnlineProtectedRoute";

const HomePage = lazy(() =>
  import("./pages/HomePage").then((m) => ({ default: m.HomePage }))
);
const MobileHomePage = lazy(() =>
  import("./pages/MobileHomePage").then((m) => ({ default: m.MobileHomePage }))
);
const OnlineLearningPage = lazy(() =>
  import("./pages/OnlineLearningPage").then((m) => ({ default: m.OnlineLearningPage }))
);
const ForSchoolsPage = lazy(() =>
  import("./pages/ForSchoolsPage").then((m) => ({ default: m.ForSchoolsPage }))
);
const AboutPage = lazy(() =>
  import("./pages/AboutPage").then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import("./pages/ContactPage").then((m) => ({ default: m.ContactPage }))
);
const SkilvynTools = lazy(() => import("./pages/skilvynTools"));
const LegalPage = lazy(() => import("./pages/LegalPage"));
const StudentAuthPage = lazy(() => import("./pages/StudentAuthPage"));
const CheckoutPage = lazy(() => import("./pages/CheckoutPage"));
const StudentDashboardPage = lazy(() => import("./pages/StudentDashboardPage"));
const StudentPdfsPage = lazy(() => import("./pages/StudentPdfsPage"));
const StudentVideosPage = lazy(() => import("./pages/StudentVideosPage"));
const StudentDoubtsPage = lazy(() => import("./pages/StudentDoubtsPage"));
const StudentProfilePage = lazy(() => import("./pages/StudentProfilePage"));
const EarnPage = lazy(() => import("./pages/EarnPage"));
const AffiliateDashboardPage = lazy(() => import("./pages/AffiliateDashboardPage"));
const AdminFinancialDashboardPage = lazy(() => import("./pages/AdminFinancialDashboardPage"));
const ReferralLandingPage = lazy(() => import("./pages/ReferralLandingPage"));
const StudentAccessPage = lazy(() => import("./pages/StudentAccessPage"));
const EnrollmentPassPage = lazy(() => import("./pages/EnrollmentPassPage"));

const RouteFallback = () => (
  <div className="min-h-[40vh] flex items-center justify-center text-sm opacity-70">
    Loading…
  </div>
);

const useFrontendProtection = () => {
  useEffect(() => {
    const handleContextMenu = (event: MouseEvent) => {
      event.preventDefault();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      if (event.key === "F12") {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      if (
        event.ctrlKey &&
        event.shiftKey &&
        ["i", "j", "c"].includes(key)
      ) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      if (event.ctrlKey && key === "u") {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
    };

    const handleDragStart = (event: DragEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.tagName === "IMG") {
        event.preventDefault();
      }
    };

    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("dragstart", handleDragStart);

    const style = document.createElement("style");
    style.setAttribute("data-skilvyn-protection", "true");
    style.textContent = `
      ::selection {
        background: transparent !important;
        color: inherit !important;
      }
      ::-moz-selection {
        background: transparent !important;
        color: inherit !important;
      }
      img {
        -webkit-user-drag: none !important;
        user-select: none !important;
      }
    `;
    document.head.appendChild(style);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("dragstart", handleDragStart);
      style.remove();
    };
  }, []);
};

const MOBILE_BREAKPOINT = 768;

function useIsMobile(): boolean {
  const getIsMobile = () => {
    if (typeof window === "undefined") return false;
    return window.innerWidth <= MOBILE_BREAKPOINT;
  };

  const [isMobile, setIsMobile] = useState(getIsMobile);

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      `(max-width: ${MOBILE_BREAKPOINT}px)`
    );
    const handleChange = (event: MediaQueryListEvent) => {
      setIsMobile(event.matches);
    };
    setIsMobile(mediaQuery.matches);
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  return isMobile;
}

const LandingPage: React.FC = () => {
  const isMobile = useIsMobile();
  return (
    <div className="flex min-h-full flex-1 flex-col">
      {isMobile ? <MobileHomePage /> : <HomePage />}
    </div>
  );
};

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);
  return null;
};

const isLightEditorialRoute = (pathname: string): boolean => {
  return (
    pathname === "/online-learning" ||
    pathname === "/student/auth" ||
    pathname === "/course/checkout" ||
    pathname === "/affiliate/dashboard" ||
    pathname === "/earn" ||
    pathname === "/admin/finance" ||
    [
      "/student/dashboard",
      "/student/pdfs",
      "/student/videos",
      "/student/doubts",
      "/student/profile",
      "/student/pass",
    ].some((p) => pathname.startsWith(p))
  );
};

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const isLandingPage = location.pathname === "/";
  const isMobile = useIsMobile();
  const isMobileLanding = isLandingPage && isMobile;
  const isLightEditorial = isLightEditorialRoute(location.pathname);

  return (
    <div
      className={[
        "min-h-screen",
        "flex",
        "flex-col",
        isLightEditorial ? "" : "selection:bg-transparent selection:text-inherit",
        "font-sans",
        "antialiased",
        isLightEditorial
          ? "bg-skilvyn-ivory text-skilvyn-navy"
          : isMobileLanding
          ? "bg-[#F7F8FA] text-[#101A2C]"
          : "bg-[#050A14] text-[#E8ECF2]",
      ].join(" ")}
    >
      {!isMobileLanding && !isLightEditorial ? <Navbar /> : null}
      <main className="flex flex-grow flex-col">{children}</main>
      {!isMobileLanding && !isLightEditorial ? <Footer /> : null}
    </div>
  );
};

const AppRoutes: React.FC = () => {
  return (
    <Suspense fallback={<RouteFallback />}>
      <div className="flex flex-grow flex-col">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/online-learning" element={<OnlineLearningPage />} />
          <Route path="/for-schools" element={<ForSchoolsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/legal" element={<LegalPage />} />
          <Route path="/skilvyn-tools" element={<SkilvynTools />} />
          {/* Public enrollment pass route: accessible from QR scan without student login */}
          <Route
            path="/student/pass/:token"
            element={<EnrollmentPassPage />}
          />

          <Route path="/course/checkout" element={<CheckoutPage />} />
          <Route path="/student/auth" element={<StudentAuthPage />} />
          <Route
            path="/student/dashboard"
            element={
              <OnlineProtectedRoute requiredRole="online_student">
                <StudentDashboardPage />
              </OnlineProtectedRoute>
            }
          />
          <Route path="/student/batch" element={<Navigate to="/student/dashboard#cohort" replace />} />
          <Route
            path="/student/pdfs"
            element={
              <OnlineProtectedRoute requiredRole="online_student">
                <StudentPdfsPage />
              </OnlineProtectedRoute>
            }
          />
          <Route
            path="/student/videos"
            element={
              <OnlineProtectedRoute requiredRole="online_student">
                <StudentVideosPage />
              </OnlineProtectedRoute>
            }
          />
          <Route
            path="/student/doubts"
            element={
              <OnlineProtectedRoute requiredRole="online_student">
                <StudentDoubtsPage />
              </OnlineProtectedRoute>
            }
          />
          <Route
            path="/student/profile"
            element={
              <OnlineProtectedRoute requiredRole="online_student">
                <StudentProfilePage />
              </OnlineProtectedRoute>
            }
          />
          <Route path="/student/access/:token" element={<StudentAccessPage />} />

          <Route path="/earn" element={<EarnPage />} />
          <Route
            path="/affiliate/dashboard"
            element={
              <OnlineProtectedRoute requiredRole="affiliate">
                <AffiliateDashboardPage />
              </OnlineProtectedRoute>
            }
          />
          <Route path="/admin/finance" element={<AdminFinancialDashboardPage />} />
          <Route path="/r/:slug" element={<ReferralLandingPage />} />

          <Route path="*" element={<LandingPage />} />
        </Routes>
      </div>
    </Suspense>
  );
};

export default function App() {
  useFrontendProtection();

  return (
    <BrowserRouter>
      <ScrollToTop />
      <PageTransitionIndicator />
      <Layout>
        <AppRoutes />
      </Layout>
    </BrowserRouter>
  );
}
