import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AuthLayout from '../components/AuthLayout.jsx';
import PasswordInput from '../components/PasswordInput.jsx';

// The form on one side of the card. "mode" is login or register.
function AuthForm({ mode, hidden }) {
  const isRegister = mode === 'register';
  const { signIn } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', agentCode: '' });
  const [showCode, setShowCode] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signIn(mode, isRegister ? form : { email: form.email, password: form.password });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className={`auth-form face face-${mode}`} onSubmit={submit} inert={hidden}>
      <h2 tabIndex={-1}>{isRegister ? 'Create your account' : 'Log in'}</h2>

      {isRegister && (
        <label>Name
          <input name="name" value={form.name} onChange={update} autoComplete="name" maxLength={60} required />
        </label>
      )}
      <label>Email
        <input name="email" type="email" value={form.email} onChange={update} autoComplete="email" required />
      </label>
      <PasswordInput value={form.password} onChange={update} isNew={isRegister} />
      {!isRegister && <Link className="forgot" to="/forgot-password">Forgot password?</Link>}

      {isRegister && (showCode ? (
        <label>Agent code
          <input name="agentCode" value={form.agentCode} onChange={update} autoComplete="off" />
          <small>Your support manager gives you this</small>
        </label>
      ) : (
        <button type="button" className="text-button" onClick={() => setShowCode(true)}>
          I am a support agent
        </button>
      ))}

      {error && <p className="error" role="alert">{error}</p>}
      <button className="button" disabled={busy}>
        {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
      </button>
      <p className="auth-switch">
        {isRegister ? 'Already have an account? ' : 'New here? '}
        <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link>
      </p>
    </form>
  );
}

// Login is the front of the card and register is the back. Changing page turns the card over.
export default function AuthPage({ mode }) {
  const card = useRef(null);
  const lastMode = useRef(mode);

  // After a flip, move keyboard and screen reader focus to the side now showing
  useEffect(() => {
    if (lastMode.current === mode) return;
    lastMode.current = mode;
    card.current.querySelector(`.face-${mode} h2`).focus({ preventScroll: true });
  }, [mode]);

  return (
    <AuthLayout>
      <div className="flip">
        <div ref={card} className={`flip-card ${mode === 'register' ? 'flipped' : ''}`}>
          <AuthForm mode="login" hidden={mode !== 'login'} />
          <AuthForm mode="register" hidden={mode !== 'register'} />
        </div>
      </div>
    </AuthLayout>
  );
}
