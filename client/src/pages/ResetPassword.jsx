import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import AuthLayout from '../components/AuthLayout.jsx';
import PasswordInput from '../components/PasswordInput.jsx';

// Opened from the link in the email: /reset-password?token=...
export default function ResetPassword() {
  const { logout } = useAuth();
  const [params] = useSearchParams();
  const token = params.get('token');
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/auth/reset-password', { method: 'POST', body: { token, password } });
      logout();
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      {done ? (
        <div className="auth-form">
          <h2>Password changed</h2>
          <p>You can now log in with your new password.</p>
          <Link className="button" to="/login">Log in</Link>
        </div>
      ) : !token ? (
        <div className="auth-form">
          <h2>This link is not complete</h2>
          <p>Open the link from your email again, or ask for a new one.</p>
          <Link className="button" to="/forgot-password">Get a new link</Link>
        </div>
      ) : (
        <form className="auth-form" onSubmit={submit}>
          <h2>Choose a new password</h2>
          <PasswordInput label="New password" value={password} onChange={(e) => setPassword(e.target.value)} isNew />
          {error && <p className="error" role="alert">{error}</p>}
          <button className="button" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
          <Link to="/forgot-password">Get a new link</Link>
        </form>
      )}
    </AuthLayout>
  );
}
