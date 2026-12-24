import { useRef, useState } from 'react';
import { api } from '../api.js';

// A bin button that asks first, then deletes the ticket and calls onDeleted.
export default function DeleteTicket({ ticket, onDeleted }) {
  const dialog = useRef(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function open() {
    setError('');
    dialog.current.showModal();
  }

  async function remove() {
    setError('');
    setBusy(true);
    try {
      await api(`/tickets/${ticket._id}`, { method: 'DELETE' });
      dialog.current?.close();
      onDeleted();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="delete-button" onClick={open} aria-label={`Delete ticket ${ticket.number}`} title="Delete ticket">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
        </svg>
      </button>
      <dialog ref={dialog} className="confirm" aria-label="Delete ticket">
        <h2>Delete ticket {ticket.number}?</h2>
        <p className="confirm-subject">{ticket.subject}</p>
        <p>The ticket and all its replies will be gone. This cannot be undone.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="confirm-actions">
          <button type="button" className="button button-quiet" onClick={() => dialog.current.close()} disabled={busy}>Keep ticket</button>
          <button type="button" className="button button-danger" onClick={remove} disabled={busy}>{busy ? 'Deleting…' : 'Delete ticket'}</button>
        </div>
      </dialog>
    </>
  );
}
