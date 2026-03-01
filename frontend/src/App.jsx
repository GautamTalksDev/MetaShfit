import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { authStore } from './store/authStore.js';
import { supabase } from './lib/supabase.js';
import { Login } from './pages/Login.jsx';
import { Signup } from './pages/Signup.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Settings } from './pages/Settings.jsx';
import { Status } from './pages/Status.jsx';
import { Systems } from './pages/Systems.jsx';
import { Incidents } from './pages/Incidents.jsx';
import { Replay } from './pages/Replay.jsx';
import { AppShell } from './components/AppShell.jsx';

function RequireAuth({ children }) {
  const session = authStore((s) => s.session);
  const initialized = authStore((s) => s.initialized);
  const isAuthRequired = !!supabase;

  if (!isAuthRequired) return children;
  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <p className="text-slate-400">Loading…</p>
      </div>
    );
  }
  if (!session) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const init = authStore((s) => s.init);
  const subscribeToAuth = authStore((s) => s.subscribeToAuth);

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    const unsub = subscribeToAuth();
    return unsub;
  }, [subscribeToAuth]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route
          element={
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          }
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/systems" element={<Systems />} />
          <Route path="/incidents" element={<Incidents />} />
          <Route path="/replay" element={<Replay />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="/status" element={<Status />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
