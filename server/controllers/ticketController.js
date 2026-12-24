import Ticket, { PRIORITIES, STATUSES } from '../models/Ticket.js';
import { nextTicketNumber } from '../models/Counter.js';

const PAGE_SIZE = 10;

// Agents see every ticket. Users see only their own.
const visibleTo = (user) => (user.role === 'agent' ? {} : { createdBy: user._id });

const withPeople = (query) =>
  query.populate('createdBy', 'name email role').populate('replies.author', 'name role');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/tickets?status=Open&priority=High&search=wifi&page=1
export async function listTickets(req, res) {
  const { status, priority, search } = req.query;
  const filter = visibleTo(req.user);

  if (STATUSES.includes(status)) filter.status = status;
  if (PRIORITIES.includes(priority)) filter.priority = priority;
  if (typeof search === 'string' && search.trim()) {
    const text = search.trim().replace(/^#/, '');
    filter.$or = [{ subject: { $regex: escapeRegex(text), $options: 'i' } }];
    if (/^\d{1,9}$/.test(text)) filter.$or.push({ number: Number(text) });
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const [tickets, total] = await Promise.all([
    Ticket.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate('createdBy', 'name'),
    Ticket.countDocuments(filter),
  ]);

  res.json({
    tickets: tickets.map((t) => ({
      _id: t._id,
      number: t.number,
      subject: t.subject,
      priority: t.priority,
      status: t.status,
      createdBy: t.createdBy,
      replyCount: t.replies.length,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    })),
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    total,
  });
}

// GET /api/tickets/stats
export async function ticketStats(req, res) {
  const base = visibleTo(req.user);
  const counts = await Promise.all(
    STATUSES.map((status) => Ticket.countDocuments({ ...base, status }))
  );
  res.json(Object.fromEntries(STATUSES.map((status, i) => [status, counts[i]])));
}

// POST /api/tickets
export async function createTicket(req, res) {
  const { subject, description, priority } = req.body || {};
  const ticket = new Ticket({ subject, description, priority, createdBy: req.user._id });
  await ticket.validate(); // check first, so a bad request doesn't use up a number
  ticket.number = await nextTicketNumber();
  await ticket.save();
  res.status(201).json({ ticket });
}

// Finds a ticket the current user is allowed to see, or answers 404
async function findTicket(req, res) {
  const ticket = await Ticket.findOne({ _id: req.params.id, ...visibleTo(req.user) });
  if (!ticket) res.status(404).json({ message: 'Ticket not found' });
  return ticket;
}

// GET /api/tickets/:id
export async function getTicket(req, res) {
  const ticket = await findTicket(req, res);
  if (!ticket) return;
  res.json({ ticket: await withPeople(Ticket.findById(ticket._id)) });
}

// PATCH /api/tickets/:id/status   (agents only)
export async function updateStatus(req, res) {
  const { status } = req.body || {};
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ message: `Status must be one of: ${STATUSES.join(', ')}` });
  }
  const ticket = await findTicket(req, res);
  if (!ticket) return;

  ticket.status = status;
  await ticket.save();
  res.json({ ticket: await withPeople(Ticket.findById(ticket._id)) });
}

// POST /api/tickets/:id/replies
export async function addReply(req, res) {
  const { message } = req.body || {};
  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ message: 'Write a message first' });
  }
  const ticket = await findTicket(req, res);
  if (!ticket) return;
  if (ticket.status === 'Closed') {
    return res.status(409).json({ message: 'This ticket is closed' });
  }

  ticket.replies.push({ author: req.user._id, message });
  // Agent replied: we wait for the customer. Customer replied: it needs an agent again.
  ticket.status = req.user.role === 'agent' ? 'Pending' : 'Open';
  await ticket.save();
  res.status(201).json({ ticket: await withPeople(Ticket.findById(ticket._id)) });
}

// DELETE /api/tickets/:id
// findTicket already limits users to their own tickets, while agents can reach all of them
export async function deleteTicket(req, res) {
  const ticket = await findTicket(req, res);
  if (!ticket) return;
  await ticket.deleteOne();
  res.json({ message: `Ticket ${ticket.number} was deleted` });
}
