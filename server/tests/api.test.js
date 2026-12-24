// Run with: npm test   (needs TEST_MONGO_URI, a database that may be wiped)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import mongoose from 'mongoose';

if (!process.env.TEST_MONGO_URI) throw new Error('Set TEST_MONGO_URI to an empty test database');
process.env.MONGO_URI = process.env.TEST_MONGO_URI;
process.env.JWT_SECRET = 'test-secret';
process.env.AGENT_SIGNUP_CODE = 'agent-code';
process.env.EMAIL_USER = ''; // tests must never send real email
process.env.EMAIL_PASS = '';
process.env.NODE_ENV = 'test';

const { default: app } = await import('../app.js');
const { connectDB } = await import('../config/db.js');

let server, base, sara, omar, agent, ticketId;

async function call(method, path, { token, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}
const register = (name, extra = {}) =>
  call('POST', '/auth/register', { body: { name, email: `${name}@test.com`, password: 'password1', ...extra } });

before(async () => {
  await connectDB();
  for (const model of Object.values(mongoose.models)) await model.deleteMany({});
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api`;
});
after(async () => {
  server.close();
  await mongoose.disconnect();
});

test('register creates users and agents', async () => {
  const a = await register('sara', { role: 'agent' });
  assert.equal(a.status, 201);
  assert.equal(a.data.user.role, 'user', 'role in the request must be ignored');
  assert.equal(a.data.user.password, undefined);
  sara = a.data.token;
  omar = (await register('omar')).data.token;
  const b = await register('agent', { agentCode: 'agent-code' });
  assert.equal(b.data.user.role, 'agent');
  agent = b.data.token;
});

test('register rejects bad input', async () => {
  assert.equal((await register('sara')).status, 409);
  assert.equal((await register('x', { password: 'short' })).status, 400);
  assert.equal((await register('x', { email: 'nope' })).status, 400);
  assert.equal((await register('x', { agentCode: 'wrong' })).status, 403);
});

test('login works and refuses wrong or injected values', async () => {
  const login = (body) => call('POST', '/auth/login', { body });
  assert.equal((await login({ email: 'SARA@test.com', password: 'password1' })).status, 200);
  assert.equal((await login({ email: 'sara@test.com', password: 'wrong' })).status, 401);
  assert.equal((await login({ email: { $ne: null }, password: 'password1' })).status, 400);
  assert.equal((await call('GET', '/tickets')).status, 401);
  assert.equal((await call('GET', '/auth/me', { token: 'bad' })).status, 401);
});

test('create a ticket', async () => {
  const bad = await call('POST', '/tickets', { token: sara, body: { subject: '' } });
  assert.equal(bad.status, 400);
  const badPriority = await call('POST', '/tickets', { token: sara, body: { subject: 'a', description: 'b', priority: 'Urgent' } });
  assert.equal(badPriority.status, 400);
  const ok = await call('POST', '/tickets', {
    token: sara, body: { subject: 'Wifi (down)', description: 'No internet', priority: 'High' },
  });
  assert.equal(ok.status, 201);
  assert.equal(ok.data.ticket.number, 1001);
  assert.equal(ok.data.ticket.status, 'Open');
  ticketId = ok.data.ticket._id;
});

test('users cannot reach tickets of other users', async () => {
  assert.equal((await call('GET', `/tickets/${ticketId}`, { token: omar })).status, 404);
  assert.equal((await call('POST', `/tickets/${ticketId}/replies`, { token: omar, body: { message: 'hi' } })).status, 404);
  assert.equal((await call('GET', '/tickets', { token: omar })).data.total, 0);
  assert.equal((await call('GET', '/tickets', { token: agent })).data.total, 1);
  assert.equal((await call('GET', '/tickets/not-an-id', { token: sara })).status, 400);
});

test('filters and search', async () => {
  const total = async (q) => (await call('GET', `/tickets?${q}`, { token: sara })).data.total;
  assert.equal(await total('priority=High'), 1);
  assert.equal(await total('priority=Low'), 0);
  assert.equal(await total('search=' + encodeURIComponent('wifi (')), 1);
  assert.equal(await total('search=%231001'), 1);
  assert.equal(await total('search=printer'), 0);
});

test('replies move the status', async () => {
  const reply = (token) => call('POST', `/tickets/${ticketId}/replies`, { token, body: { message: 'Hello' } });
  assert.equal((await reply(agent)).data.ticket.status, 'Pending');
  const second = await reply(sara);
  assert.equal(second.data.ticket.status, 'Open');
  assert.equal(second.data.ticket.replies.length, 2);
  assert.equal(second.data.ticket.replies[0].author.role, 'agent');
});

test('only agents change status, and closed tickets take no replies', async () => {
  const set = (token, status) => call('PATCH', `/tickets/${ticketId}/status`, { token, body: { status } });
  assert.equal((await set(sara, 'Closed')).status, 403);
  assert.equal((await set(agent, 'Done')).status, 400);
  assert.equal((await set(agent, 'Closed')).data.ticket.status, 'Closed');
  const reply = await call('POST', `/tickets/${ticketId}/replies`, { token: sara, body: { message: 'Hi' } });
  assert.equal(reply.status, 409);
  assert.deepEqual((await call('GET', '/tickets/stats', { token: agent })).data, { Open: 0, Pending: 0, Closed: 1 });
});

test('forgot password: the link works once and ends old sessions', async (t) => {
  const forgot = (email) => call('POST', '/auth/forgot-password', { body: { email } });
  const reset = (token, password) => call('POST', '/auth/reset-password', { body: { token, password } });
  const login = (password) => call('POST', '/auth/login', { body: { email: 'omar@test.com', password } });

  const log = t.mock.method(console, 'log', () => {});
  const known = await forgot('OMAR@test.com');
  const unknown = await forgot('nobody@test.com');
  assert.deepEqual(known, unknown, 'the answer must not show who has an account');
  assert.equal(log.mock.callCount(), 1);
  const token = log.mock.calls[0].arguments[0].match(/token=(\w+)/)[1];
  assert.equal((await forgot({ $ne: null })).status, 400);

  assert.equal((await reset(token, 'short')).status, 400);
  assert.equal((await reset('wrong', 'new-password')).status, 400);
  assert.equal((await reset({ $ne: null }, 'new-password')).status, 400);
  await new Promise((done) => setTimeout(done, 1100)); // tokens count time in whole seconds
  assert.equal((await reset(token, 'new-password')).status, 200);
  assert.equal((await reset(token, 'other-password')).status, 400, 'a used link must stop working');

  assert.equal((await login('password1')).status, 401);
  assert.equal((await call('GET', '/auth/me', { token: omar })).status, 401, 'old sessions must end');
  const fresh = await login('new-password');
  assert.equal((await call('GET', '/auth/me', { token: fresh.data.token })).status, 200);
});

test('an expired reset link is refused', async (t) => {
  const log = t.mock.method(console, 'log', () => {});
  await call('POST', '/auth/forgot-password', { body: { email: 'sara@test.com' } });
  const token = log.mock.calls[0].arguments[0].match(/token=(\w+)/)[1];
  await mongoose.models.User.updateOne({ email: 'sara@test.com' }, { resetTokenExpires: new Date(Date.now() - 1000) });
  const res = await call('POST', '/auth/reset-password', { body: { token, password: 'new-password' } });
  assert.equal(res.status, 400);
});

test('users delete only their own tickets, agents delete any', async () => {
  // Fresh accounts, because the password tests above changed the others
  const mine = (await register('dina')).data.token;
  const other = (await register('hamza')).data.token;
  const create = async () =>
    (await call('POST', '/tickets', { token: mine, body: { subject: 'Delete me', description: 'x' } })).data.ticket._id;
  const remove = (id, token) => call('DELETE', `/tickets/${id}`, { token });

  const first = await create();
  assert.equal((await remove(first)).status, 401);
  assert.equal((await remove(first, other)).status, 404);
  assert.equal((await call('GET', `/tickets/${first}`, { token: mine })).status, 200, 'must still exist');
  assert.equal((await remove(first, mine)).status, 200);
  assert.equal((await remove(first, mine)).status, 404);

  const second = await create();
  assert.equal((await remove(second, agent)).status, 200);
  assert.equal((await call('GET', `/tickets/${second}`, { token: mine })).status, 404);
});
