import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { register, login, forgotPassword, resetPassword, me } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

// Slows down password guessing
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Try again in 15 minutes' },
});

router.post('/register', limiter, register);
router.post('/login', limiter, login);
router.post('/forgot-password', limiter, forgotPassword);
router.post('/reset-password', limiter, resetPassword);
router.get('/me', protect, me);

export default router;
