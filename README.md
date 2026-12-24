# MERN-03 IssueDesk — Support Ticket Portal

**Live site:** https://issuedesk-delta.vercel.app

![IssueDesk ticket list with Open, Pending and Closed tickets](client/public/og-image.png)

Customers report problems as tickets. Support agents answer them and move each ticket from Open to Pending to Closed.

Built with MongoDB, Express, React and Node.

## Features

- Register and log in with JWT, as a user or a support agent
- Forgot password by email link, and Show/Hide on password fields
- Create tickets with Low, Medium or High priority
- Status workflow: Open, Pending, Closed
- Reply thread on every ticket
- Delete a ticket, after a confirmation: users their own, agents any
- Search, filters and page numbers
- Users see only their own tickets; agents see all of them

## Run it on your computer

You need Node 20 or newer and a free MongoDB Atlas database.

**1. Backend**

```bash
cd server
npm install
cp .env.example .env     # on Windows: copy .env.example .env
npm run seed             # optional demo data
npm run dev
```

Fill in `.env` before running `npm run seed`. The API runs on http://localhost:5000.

**2. Frontend** (in a second terminal)

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173.

### Demo accounts

`npm run seed` creates these, with the password `demo12345` (set `DEMO_PASSWORD` in `.env` to change it).

| Role | Email |
| --- | --- |
| User | user@demo.com |
| Agent | agent@demo.com |

These accounts are for your own copy. They do not work on the live site, where you can create a free account instead.

Agents can read every ticket, so never use this known password on a site with real tickets.

## Environment variables

| File | Name | Meaning |
| --- | --- | --- |
| server | `PORT` | Port of the API, 5000 by default |
| server | `MONGO_URI` | MongoDB connection string |
| server | `JWT_SECRET` | Long random text used to sign login tokens |
| server | `JWT_EXPIRES_IN` | How long a login lasts, for example `7d` |
| server | `AGENT_SIGNUP_CODE` | Code that makes a new account an agent |
| server | `CLIENT_URL` | Address of the React app, allowed by CORS |
| server | `EMAIL_USER` | Gmail address that sends the reset emails (optional) |
| server | `EMAIL_PASS` | Google App Password for that address (optional) |
| client | `VITE_API_URL` | Address of the API, ending in `/api` |

## Forgot password

The reset link works once, for 30 minutes. Changing the password logs out every other session.

- **On your computer:** leave `EMAIL_USER` and `EMAIL_PASS` empty. The link is printed in the server terminal.
- **On a live site:** set both, set `CLIENT_URL` to the site address and `NODE_ENV` to `production`. For Gmail, `EMAIL_PASS` is an App Password, which needs 2-Step Verification on the Google account.

## Status workflow

| What happens | New status |
| --- | --- |
| A ticket is created | Open |
| An agent replies | Pending (waiting for the customer) |
| The customer replies | Open (needs an agent again) |
| An agent changes it by hand | Open, Pending or Closed |

A closed ticket takes no replies until an agent opens it again.

## Folders

```
server/
  index.js        starts the server
  app.js          Express app and routes
  config/         database connection
  models/         User, Ticket, Counter
  middleware/     login check, agent check, errors
  controllers/    what each route does
  routes/         API addresses
  utils/          sending email
  tests/          API tests
client/src/
  api.js          sends every request to the backend
  context/        who is logged in
  components/     shared parts
  pages/          one file per screen
```

## Tests

Set `TEST_MONGO_URI` in `server/.env` to a separate database. **The tests delete everything in it.** Then:

```bash
cd server
npm test
```

## Deployment

The live version runs as two Vercel projects from this one repository.

| Project | Root directory | Address |
| --- | --- | --- |
| Website | `client` | https://issuedesk-delta.vercel.app |
| API | `server` | https://issuedesk-api.vercel.app |

Set the variables above in each project. `CLIENT_URL` must be the website address and `VITE_API_URL` the API address ending in `/api`. Each push to `main` updates both.

## API

See [API.md](API.md).
