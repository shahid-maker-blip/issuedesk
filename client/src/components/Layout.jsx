import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from './Logo.jsx';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" aria-label="IssueDesk, all tickets"><Logo /></Link>
          <div className="account">
            <span className="account-name">
              {user.name}
              {user.role === 'agent' && <span className="agent-tag">Agent</span>}
            </span>
            <button className="link-button" onClick={logout}>Log out</button>
          </div>
        </div>
      </header>
      <main className="page">{children}</main>
    </>
  );
}
