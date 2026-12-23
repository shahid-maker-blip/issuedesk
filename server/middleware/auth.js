import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Checks the token and puts the logged-in user on req.user
export async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Please log in first' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Your session has expired. Please log in again' });
  }

  const user = await User.findById(payload.id);
  if (!user) return res.status(401).json({ message: 'This account no longer exists' });

  // A password change logs out every older session (iat = when the token was made, in seconds)
  if (user.passwordChangedAt && payload.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
    return res.status(401).json({ message: 'Your password was changed. Please log in again' });
  }

  req.user = user;
  next();
}

// Use after protect: only support agents may continue
export function agentOnly(req, res, next) {
  if (req.user.role !== 'agent') {
    return res.status(403).json({ message: 'Only support agents can do this' });
  }
  next();
}
