import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { PublicLayout } from './layouts/PublicLayout.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { GuidePage } from './pages/GuidePage.jsx';
import { DropOffPage } from './pages/DropOffPage.jsx';
import { SubmitPage } from './pages/SubmitPage.jsx';
import { TrackPage } from './pages/TrackPage.jsx';
import { AdminLoginPage } from './pages/AdminLoginPage.jsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.jsx';
import { AdminRequestDetailPage } from './pages/AdminRequestDetailPage.jsx';

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="font-mono text-xs tracking-[0.2em] text-[#D4FF00] uppercase">404 // NOT FOUND</p>
      <h1 className="mt-3 font-display text-5xl tracking-wide text-[#F5F5EB] uppercase">
        ROUTE NOT FOUND
      </h1>
      <p className="mt-2 text-sm text-[#888888]">
        The EcoTrack route you requested does not exist.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center bg-[#D4FF00] px-5 py-2.5 font-mono text-xs font-bold tracking-wider text-[#080808] uppercase hover:bg-[#B8DF00]"
      >
        Return Home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/guide" element={<GuidePage />} />
          <Route path="/drop-off" element={<DropOffPage />} />
          <Route path="/submit" element={<SubmitPage />} />
          <Route path="/track" element={<TrackPage />} />
          <Route path="/qr_tracking" element={<Navigate to="/track" replace />} />

          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/requests/:id"
            element={
              <ProtectedRoute>
                <AdminRequestDetailPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
