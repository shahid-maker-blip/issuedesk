import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import TicketCard from '../components/TicketCard.jsx';
import DeleteTicket from '../components/DeleteTicket.jsx';

const STATUSES = ['Open', 'Pending', 'Closed'];

export default function Dashboard() {
  const { user } = useAuth();
  const isAgent = user.role === 'agent';

  // Filters live in the page address, so Back and refresh keep them
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const priority = params.get('priority') || '';
  const search = params.get('search') || '';
  const filtered = Boolean(status || priority || search);

  const [text, setText] = useState(search);
  const [stats, setStats] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0); // goes up by one to load the list again

  function setFilter(name, value) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(name, value);
      else next.delete(name);
      if (name !== 'page') next.delete('page');
      return next;
    }, { replace: true });
  }

  // Wait until typing stops before searching
  useEffect(() => {
    if (text.trim() === search) return;
    const timer = setTimeout(() => setFilter('search', text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    let current = true; // ignore answers to older filters
    setError('');
    Promise.all([api(`/tickets?${params}`), api('/tickets/stats')])
      .then(([list, counts]) => {
        if (!current) return;
        setResult(list);
        setStats(counts);
      })
      .catch((err) => current && setError(err.message));
    return () => { current = false; };
  }, [params, reload]);

  function afterDelete() {
    // Deleted the last ticket on this page: go back one page
    if (result.tickets.length === 1 && result.page > 1) setFilter('page', String(result.page - 1));
    else setReload(reload + 1);
  }

  const all = stats && STATUSES.reduce((sum, s) => sum + stats[s], 0);

  return (
    <>
      <div className="page-head">
        <h1>{isAgent ? 'All tickets' : 'Your tickets'}</h1>
        <Link to="/new" className="button">New ticket</Link>
      </div>

      <div className="tabs" role="group" aria-label="Filter by status">
        {['', ...STATUSES].map((s) => (
          <button key={s} className="tab" aria-pressed={status === s} onClick={() => setFilter('status', s)}>
            {s || 'All'} <span className="tab-count">{stats ? (s ? stats[s] : all) : '–'}</span>
          </button>
        ))}
      </div>

      <div className="filters">
        <input
          type="search" placeholder="Search by subject or number" aria-label="Search tickets"
          value={text} onChange={(e) => setText(e.target.value)}
        />
        <select aria-label="Filter by priority" value={priority} onChange={(e) => setFilter('priority', e.target.value)}>
          <option value="">Any priority</option>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!result && !error && <p className="muted">Loading tickets…</p>}

      {result && result.tickets.length === 0 && (
        <div className="empty">
          {filtered ? (
            <>
              <p>No tickets match these filters.</p>
              <button className="button button-quiet" onClick={() => { setText(''); setParams({}); }}>Clear filters</button>
            </>
          ) : isAgent ? (
            <p>No tickets yet. New ones will appear here.</p>
          ) : (
            <>
              <p>You have no tickets. If something is not working, tell us about it.</p>
              <Link to="/new" className="button button-quiet">Create your first ticket</Link>
            </>
          )}
        </div>
      )}

      {result && (
        <div className="ticket-list">
          {result.tickets.map((ticket) => (
            <div key={ticket._id} className="ticket-row">
              <TicketCard ticket={ticket} showOwner={isAgent} />
              <DeleteTicket ticket={ticket} onDeleted={afterDelete} />
            </div>
          ))}
        </div>
      )}

      {result && result.pages > 1 && (
        <nav className="pager" aria-label="Pages">
          <button className="button button-quiet" disabled={result.page <= 1} onClick={() => setFilter('page', String(result.page - 1))}>Newer</button>
          <span>Page {result.page} of {result.pages}</span>
          <button className="button button-quiet" disabled={result.page >= result.pages} onClick={() => setFilter('page', String(result.page + 1))}>Older</button>
        </nav>
      )}
    </>
  );
}
