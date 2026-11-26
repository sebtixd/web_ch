import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Overview from './pages/Overview';
import Documents from './pages/Documents';
import Invoices from './pages/Invoices';
import Users from './pages/Users';
import Reports from './pages/Reports';
import SystemStatus from './pages/SystemStatus';
import Activity from './pages/Activity';

function ProtectedRoute() {
  const { token, loading } = useAuth();
  if (loading) {
    return <div className="boot-screen"><span className="boot-spinner" />Loading your workspace…</div>;
  }
  if (!token) return <Navigate to="/login" replace />;
  return <Layout />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Overview />} />
        <Route path="/documents" element={<Documents />} />
        <Route path="/invoices" element={<Invoices />} />
        <Route path="/users" element={<Users />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/system" element={<SystemStatus />} />
        <Route path="/activity" element={<Activity />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
