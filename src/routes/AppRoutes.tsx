import { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { HomePage } from '../pages/HomePage';
import { EventsPage } from '../pages/EventsPage';
import { ExploreClubsPage } from '../pages/ExploreClubsPage';
import { AboutPage } from '../pages/AboutPage';
import { AuthPage } from '../pages/AuthPage';
import { Dashboard } from '../pages/Dashboard';
export function AppRoutes() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <Navbar />
      <main className="wrap">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/saved" element={<EventsPage savedOnly />} />
          <Route path="/clubs" element={<ExploreClubsPage />} />
          <Route path="/about" element={<AboutPage />} />
          {['/login', '/admin/login', '/register', '/forgot-password'].map((p) => (
            <Route key={p} path={p} element={<AuthPage key={p} />} />
          ))}
          <Route path="/dashboard/*" element={<Dashboard />} />
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
