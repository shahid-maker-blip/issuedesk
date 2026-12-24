import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import DeleteTicket from '../components/DeleteTicket.jsx';
import { longDate } from '../dates.js';

const STATUSES = ['Open', 'Pending', 'Closed'];

function Message({ author, date, text, isAgent }) {
  return (
    <article className={`message ${isAgent ? 'message-agent' : ''}`}>
      <header>
        <strong>{author?.name || 'Deleted user'}</strong>
        {isAgent && <span className="agent-tag">Agent</span>}
        <time dateTime={date}>{longDate(date)}</time>
      </header>
      <p>{text}</p>
    </article>
  );
}

export default function TicketPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAgent = user.role === 'agent';

  const [ticket, setTicket] = useState(null);
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/tickets/${id}`).then((data) => setTicket(data.ticket)).catch((err) => setError(err.message));
  }, [id]);

  // Sends a change, then shows the updated ticket the server returns
  async function send(path, method, body) {
    setError('');
    setBusy(true);
    try {
      const data = await api(`/tickets/${id}${path}`, { method, body });
      setTicket(data.ticket);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submitReply(event) {
    event.preventDefault();
    if (await send('/replies', 'POST', { message: reply })) setReply('');
  }

  if (!ticket) {
    return (
      <>
        <Link to="/" className="back">All tickets</Link>
        {error ? <p className="error" role="alert">{error}</p> : <p className="muted">Loading ticket…</p>}
      </>
    );
  }

  return (
    <>
      <Link to="/" className="back">All tickets</Link>
      <div className="ticket-head">
        <div className="ticket-line">
          <span className="stub-number">{ticket.number}</span>
          <StatusBadge status={ticket.status} />
          <span className={`priority priority-${ticket.priority.toLowerCase()}`}>{ticket.priority} priority</span>
          <DeleteTicket ticket={ticket} onDeleted={() => navigate('/', { replace: true })} />
        </div>
        <h1>{ticket.subject}</h1>
        {isAgent && (
          <div className="status-switch" role="group" aria-label="Change status">
            {STATUSES.map((s) => (
              <button key={s} aria-pressed={ticket.status === s} disabled={busy || ticket.status === s}
                onClick={() => send('/status', 'PATCH', { status: s })}>{s}</button>
            ))}
          </div>
        )}
      </div>

      <section className="thread" aria-label="Conversation">
        <Message author={ticket.createdBy} date={ticket.createdAt} text={ticket.description} isAgent={ticket.createdBy?.role === 'agent'} />
        {ticket.replies.map((r) => (
          <Message key={r._id} author={r.author} date={r.createdAt} text={r.message} isAgent={r.author?.role === 'agent'} />
        ))}
      </section>

      {error && <p className="error" role="alert">{error}</p>}
      {ticket.status === 'Closed' ? (
        <p className="closed-note">
          This ticket is closed. {isAgent ? 'Set it to Open to reply again.' : <>Still have a problem? <Link to="/new">Create a new ticket</Link>.</>}
        </p>
      ) : (
        <form className="reply" onSubmit={submitReply}>
          <label>Your reply
            <textarea rows={4} value={reply} onChange={(e) => setReply(e.target.value)} maxLength={3000} required />
          </label>
          <button className="button" disabled={busy || !reply.trim()}>{busy ? 'Sending…' : 'Send reply'}</button>
        </form>
      )}
    </>
  );
}
