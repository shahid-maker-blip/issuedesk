import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import AuthPage from './pages/AuthPage.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import Dashboard from './pages/Dashboard.jsx';
import NewTicket from './pages/NewTicket.jsx';
import TicketPage from './pages/TicketPage.jsx';

function LoggedIn() {
  const { user } = useAuth();
  return user ? <Layout><Outlet /></Layout> : <Navigate to="/login" replace />;
}

function LoggedOut() {
  const { user } = useAuth();
  return user ? <Navigate to="/" replace /> : <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<LoggedOut />}>
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<LoggedIn />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/new" element={<NewTicket />} />
        <Route path="/tickets/:id" element={<TicketPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
