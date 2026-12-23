import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import AuthLayout from '../components/AuthLayout.jsx';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/auth/forgot-password', { method: 'POST', body: { email } });
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      {sent ? (
        <div className="auth-form">
          <h2>Check your email</h2>
          <p>If <strong>{email}</strong> has an account, a reset link is on its way. It works for 30 minutes.</p>
          <p className="muted">Nothing after a few minutes? Look in your spam folder.</p>
          <button className="button button-quiet" onClick={() => setSent(false)}>Try another email</button>
          <Link to="/login">Back to log in</Link>
        </div>
      ) : (
        <form className="auth-form" onSubmit={submit}>
          <h2>Forgot your password?</h2>
          <p>Enter your email and we will send you a link to choose a new one.</p>
          <label>Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="button" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
          <Link to="/login">Back to log in</Link>
        </form>
      )}
    </AuthLayout>
  );
}
