import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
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

// ── Auth Guard ────────────────────────────────────────────────────────────────
function RequireAuth({ user }) {
  if (user === undefined) return null; // still checking
  return user ? <Layout /> : <Navigate to="/login" replace />;
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  // undefined = still checking, null = not logged in, object = logged in
  const [user, setUser] = useState(undefined);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    // Show splash for at least 1.8s, then fade out once auth resolves
    const minTimer = setTimeout(() => {
      setShowSplash(false);
    }, 1800);

    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u || null);
      // If auth resolves after 1.8s, also hide splash
      clearTimeout(minTimer);
      setTimeout(() => setShowSplash(false), 1800);
    });

    return () => { unsub(); clearTimeout(minTimer); };
  }, []);

  if (showSplash) return <SplashScreen />;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login"    element={<Login    setUser={setUser} />} />
        <Route path="/register" element={<Register setUser={setUser} />} />

        <Route element={<RequireAuth user={user} />}>
          <Route path="/"             element={<Dashboard />} />
          <Route path="/category"     element={<Category />} />
          <Route path="/sub-category" element={<SubCategory />} />
          <Route path="/videos"       element={<Videos />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/alerts"       element={<Alerts />} />
          <Route path="/profile"      element={<Profile />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
