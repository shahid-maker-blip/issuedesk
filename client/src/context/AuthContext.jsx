import { createContext, useContext, useEffect, useState } from 'react';
import { api, clearToken, getToken, saveToken } from '../api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(getToken()));
  const [problem, setProblem] = useState('');

  function logout() {
    clearToken();
    setUser(null);
  }

  // After a page refresh, use the saved token to find out who is logged in
  useEffect(() => {
    window.addEventListener('session-ended', logout);
    if (getToken()) {
      api('/auth/me')
        .then((data) => setUser(data.user))
        .catch((error) => error.status !== 401 && setProblem(error.message))
        .finally(() => setChecking(false));
    }
    return () => window.removeEventListener('session-ended', logout);
  }, []);

  // path is "login" or "register"
  async function signIn(path, form) {
    clearToken();
    const data = await api(`/auth/${path}`, { method: 'POST', body: form });
    saveToken(data.token);
    setProblem('');
    setUser(data.user);
  }

  if (checking) return <p className="full-page">Loading…</p>;
  if (problem) {
    return (
      <div className="full-page">
        <p>{problem}</p>
        <button className="button" onClick={() => window.location.reload()}>Try again</button>
      </div>
    );
  }
  return <AuthContext.Provider value={{ user, signIn, logout }}>{children}</AuthContext.Provider>;
}
