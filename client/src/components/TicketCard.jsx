import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge.jsx';
import { timeAgo } from '../dates.js';

export default function TicketCard({ ticket, showOwner }) {
  const replies = ticket.replyCount === 1 ? '1 reply' : `${ticket.replyCount} replies`;
  return (
    <Link to={`/tickets/${ticket._id}`} className={`ticket ticket-${ticket.status.toLowerCase()}`}>
      <span className="stub">
        <span className="stub-number">{ticket.number}</span>
        <span className={`priority priority-${ticket.priority.toLowerCase()}`}>{ticket.priority}</span>
      </span>
      <span className="ticket-body">
        <span className="ticket-subject">{ticket.subject}</span>
        <span className="ticket-meta">
          <StatusBadge status={ticket.status} />
          {showOwner && <span>{ticket.createdBy?.name || 'Deleted user'}</span>}
          <span>{replies}</span>
          <span>Updated {timeAgo(ticket.updatedAt)}</span>
        </span>
      </span>
    </Link>
  );
}
