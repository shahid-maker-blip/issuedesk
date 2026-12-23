import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { sendResetEmail } from '../utils/email.js';

const RESET_MINUTES = 30;
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
const isGoodPassword = (password) => typeof password === 'string' && password.length >= 8;

const createToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

// POST /api/auth/register
export async function register(req, res) {
  const { name, email, password, agentCode } = req.body || {};

  if (!isGoodPassword(password)) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }

  // The role is decided here, never taken from the request
  let role = 'user';
  if (agentCode) {
    if (!process.env.AGENT_SIGNUP_CODE || agentCode !== process.env.AGENT_SIGNUP_CODE) {
      return res.status(403).json({ message: 'That agent code is not correct' });
    }
    role = 'agent';
  }

  const user = await User.create({ name, email, password, role });
  res.status(201).json({ token: createToken(user), user: publicUser(user) });
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user || !(await user.checkPassword(password))) {
    return res.status(401).json({ message: 'Email or password is incorrect' });
  }

  res.json({ token: createToken(user), user: publicUser(user) });
}

// POST /api/auth/forgot-password
export async function forgotPassword(req, res) {
  const { email } = req.body || {};
  if (typeof email !== 'string' || !email.trim()) {
    return res.status(400).json({ message: 'Email is required' });
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    await User.updateOne(
      { _id: user._id },
      {
        resetTokenHash: hashToken(token),
        resetTokenExpires: new Date(Date.now() + RESET_MINUTES * 60 * 1000),
      }
    );
    try {
      await sendResetEmail(user, token, RESET_MINUTES);
    } catch (error) {
      console.error('Reset email was not sent:', error.message);
    }
  }

  // The same answer either way, so nobody can use this to check who has an account
  res.json({ message: 'If that email has an account, a reset link is on its way' });
}

// POST /api/auth/reset-password
export async function resetPassword(req, res) {
  const { token, password } = req.body || {};
  if (!isGoodPassword(password)) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }

  const user =
    typeof token === 'string' &&
    (await User.findOne({
      resetTokenHash: hashToken(token),
      resetTokenExpires: { $gt: new Date() },
    }));
  if (!user) {
    return res.status(400).json({ message: 'This link has expired or was already used. Ask for a new one' });
  }

  user.password = password; // the User model hashes it on save
  user.passwordChangedAt = new Date();
  user.resetTokenHash = undefined; // a link works only once
  user.resetTokenExpires = undefined;
  await user.save();
  res.json({ message: 'Your password was changed' });
}

// GET /api/auth/me
export function me(req, res) {
  res.json({ user: publicUser(req.user) });
}
