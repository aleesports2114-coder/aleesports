import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './components/pages/Dashboard';
import Category from './components/pages/Category';
import SubCategory from './components/pages/SubCategory';
import Videos from './components/pages/Videos';
import Notifications from './components/pages/Notifications';
import Alerts from './components/pages/Alerts';
import Profile from './components/pages/Profile';
import SplashScreen from './components/common/SplashScreen';

// ── Auth Guard (original logic) ───────────────────────────────────────────────
function RequireAuth() {
  const isAuth = localStorage.getItem('taskpilot-auth') === 'true';
  return isAuth ? <Layout /> : <Navigate to="/login" replace />;
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setShowSplash(false), 1800);
    return () => clearTimeout(t);
  }, []);

  if (showSplash) return <SplashScreen />;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<RequireAuth />}>
          <Route path="/"              element={<Dashboard />} />
          <Route path="/category"      element={<Category />} />
          <Route path="/sub-category"  element={<SubCategory />} />
          <Route path="/videos"        element={<Videos />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/alerts"        element={<Alerts />} />
          <Route path="/profile"       element={<Profile />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
