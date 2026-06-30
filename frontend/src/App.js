import React, { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider } from "./components/Toast";
import { useTranslation } from "./translations";
import Navbar from "./components/Navbar";
import Header from "./components/Header";
import PageTransition from "./components/PageTransition";
import Landing from "./pages/Landing";
import { Login, Signup } from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import CropDiagnosis from "./pages/CropDiagnosis";
import CropRecommendation from "./pages/CropRecommendation";
import Analytics from "./pages/Analytics";
import History from "./pages/History";
import Weather from "./pages/Weather";
import Market from "./pages/Market";
import Subsidies from "./pages/Subsidies";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import "./index.css";

function Protected({ children }) {
  const { token } = useAuth();
  return token ? children : <Navigate to="/login" replace />;
}

function Shell() {
  const { token, lang } = useAuth();
  const T = useTranslation(lang);
  const location  = useLocation();
  const [open,      setOpen]      = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const isPublic = ["/","/login","/signup"].includes(location.pathname);

  const TITLES = {
    "/dashboard": T("dashboard"),
    "/diagnose": T("diagnose"),
    "/recommend": T("recommend"),
    "/analytics": T("analytics"),
    "/history": T("history"),
    "/weather": T("weather"),
    "/market": T("market"),
    "/subsidies": T("subsidies"),
    "/profile": T("profile_title"),
    "/settings": T("settings_preferences"),
  };

  if (isPublic || !token) return (
    <PageTransition>
      <Routes location={location}>
        <Route path="/"       element={<Landing />} />
        <Route path="/login"  element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="*"       element={<Navigate to="/" replace />} />
      </Routes>
    </PageTransition>
  );

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:"var(--bg)", backgroundImage:"var(--bg-pattern)", backgroundAttachment:"fixed" }}>
      <Navbar open={open} setOpen={setOpen} collapsed={collapsed} setCollapsed={setCollapsed} />
      <div className={`main-wrap${collapsed ? " shifted" : ""}`}>
        <Header title={TITLES[location.pathname] || "AgriTech"} />
        <main className="main-content">
          <PageTransition>
            <Routes location={location}>
              <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
              <Route path="/diagnose"  element={<Protected><CropDiagnosis /></Protected>} />
              <Route path="/recommend" element={<Protected><CropRecommendation /></Protected>} />
              <Route path="/analytics" element={<Protected><Analytics /></Protected>} />
              <Route path="/history"   element={<Protected><History /></Protected>} />
              <Route path="/weather"   element={<Protected><Weather /></Protected>} />
              <Route path="/market"    element={<Protected><Market /></Protected>} />
              <Route path="/subsidies" element={<Protected><Subsidies /></Protected>} />
              <Route path="/profile"   element={<Protected><Profile /></Protected>} />
              <Route path="/settings"  element={<Protected><Settings /></Protected>} />
              <Route path="*"          element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </PageTransition>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Shell />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}