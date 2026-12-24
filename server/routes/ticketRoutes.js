import { Router } from 'express';
import { protect, agentOnly } from '../middleware/auth.js';
import {
  listTickets,
  ticketStats,
  createTicket,
  getTicket,
  updateStatus,
  addReply,
  deleteTicket,
} from '../controllers/ticketController.js';

const router = Router();

router.use(protect); // every ticket route needs a login

router.route('/').get(listTickets).post(createTicket);
router.get('/stats', ticketStats); // must stay above /:id
router.route('/:id').get(getTicket).delete(deleteTicket);
router.patch('/:id/status', agentOnly, updateStatus);
router.post('/:id/replies', addReply);

export default router;
