import Logo from './Logo.jsx';

// The two-part screen shared by login, register and the password pages
export default function AuthLayout({ children }) {
  return (
    <div className="auth">
      <section className="auth-intro">
        <Logo />
        <h1>Every problem gets a ticket. Every ticket gets an answer.</h1>
        <div className="auth-ticket" aria-hidden="true">
          <span className="stub"><span className="stub-number">1042</span><span className="priority priority-high">High</span></span>
          <span className="ticket-body">
            <span className="ticket-subject">Laptop will not connect to Wi-Fi</span>
            <span className="ticket-meta"><span className="status status-closed">Closed</span></span>
          </span>
        </div>
      </section>
      {children}
    </div>
  );
}
