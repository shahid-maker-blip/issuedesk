import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

const PRIORITIES = [
  ['Low', 'It can wait'],
  ['Medium', 'It slows me down'],
  ['High', 'I cannot work'],
];

export default function NewTicket() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ subject: '', description: '', priority: 'Medium' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { ticket } = await api('/tickets', { method: 'POST', body: form });
      navigate(`/tickets/${ticket._id}`, { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <Link to="/" className="back">All tickets</Link>
      <h1>New ticket</h1>
      <label>Subject
        <input name="subject" value={form.subject} onChange={update} maxLength={120} placeholder="Printer prints blank pages" required />
      </label>
      <label>What is happening?
        <textarea name="description" rows={6} value={form.description} onChange={update} maxLength={3000} required />
        <small>Say when it started and what you already tried</small>
      </label>
      <fieldset>
        <legend>Priority</legend>
        <div className="choices">
          {PRIORITIES.map(([value, hint]) => (
            <label key={value} className="choice">
              <input type="radio" name="priority" value={value} checked={form.priority === value} onChange={update} />
              <strong>{value}</strong>
              <small>{hint}</small>
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button" disabled={busy}>{busy ? 'Creating…' : 'Create ticket'}</button>
    </form>
  );
}
