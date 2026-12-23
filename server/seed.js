// Adds demo accounts and tickets: npm run seed
// Safe to run again: it only replaces the two demo accounts and their tickets.
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Ticket from './models/Ticket.js';
import { nextTicketNumber } from './models/Counter.js';

const password = process.env.DEMO_PASSWORD || 'demo12345';
const emails = ['user@demo.com', 'agent@demo.com'];

await connectDB();
const old = await User.find({ email: { $in: emails } });
await Ticket.deleteMany({ createdBy: { $in: old.map((u) => u._id) } });
await User.deleteMany({ email: { $in: emails } });

const user = await User.create({ name: 'Esha', email: emails[0], password });
const agent = await User.create({ name: 'Shahid Raza', email: emails[1], password, role: 'agent' });

const samples = [
  ['Laptop will not connect to office Wi-Fi', 'It worked yesterday. Today it says "Cannot join network" on the second floor.', 'High', 'Pending',
    [[agent, 'Please forget the network, restart the laptop and join again. Does that change anything?']]],
  ['Need access to the shared sales folder', 'I joined the sales team this week and cannot open the shared folder.', 'Medium', 'Open', []],
  ['Printer prints blank pages', 'The printer near reception prints blank pages since this morning.', 'Low', 'Closed',
    [[agent, 'The cartridge was empty and has been replaced. Please try again.'], [user, 'Working now, thank you.']]],
  ['Cannot reset my email password', 'The reset link says it has expired, even when I open it straight away.', 'High', 'Open', []],
];

for (const [subject, description, priority, status, replies] of samples) {
  await Ticket.create({
    number: await nextTicketNumber(),
    subject, description, priority, status,
    createdBy: user._id,
    replies: replies.map(([author, message]) => ({ author: author._id, message })),
  });
}

console.log(`Demo data added. Log in as ${emails.join(' or ')} with password: ${password}`);
await mongoose.disconnect();
