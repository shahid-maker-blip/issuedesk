# IssueDesk REST API

Base address: `http://localhost:5000/api`

Requests and responses use JSON. Routes marked **Login** need this header:

```
Authorization: Bearer <token>
```

Errors always look like this:

```json
{ "message": "Ticket not found" }
```

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | Public | Check that the API is running |
| POST | `/auth/register` | Public | Create an account |
| POST | `/auth/login` | Public | Log in |
| POST | `/auth/forgot-password` | Public | Ask for a reset link |
| POST | `/auth/reset-password` | Public | Choose a new password |
| GET | `/auth/me` | Login | Current user |
| GET | `/tickets` | Login | List tickets |
| GET | `/tickets/stats` | Login | Number of tickets per status |
| POST | `/tickets` | Login | Create a ticket |
| GET | `/tickets/:id` | Login | One ticket with its replies |
| PATCH | `/tickets/:id/status` | Agent | Change the status |
| POST | `/tickets/:id/replies` | Login | Add a reply |
| DELETE | `/tickets/:id` | Login | Delete a ticket and its replies |

Users reach only their own tickets. Agents reach all of them.

## Auth

### POST /auth/register

```json
{ "name": "Esha", "email": "esha@example.com", "password": "at-least-8", "agentCode": "" }
```

`agentCode` is optional. The correct code creates an agent account.

**201**

```json
{
  "token": "eyJhbGciOi...",
  "user": { "id": "665f...", "name": "Esha", "email": "esha@example.com", "role": "user" }
}
```

Errors: `400` invalid input, `403` wrong agent code, `409` email already used.

### POST /auth/login

```json
{ "email": "esha@example.com", "password": "at-least-8" }
```

**200**: same response as register. Errors: `400` missing field, `401` wrong email or password.

### POST /auth/forgot-password

```json
{ "email": "esha@example.com" }
```

**200**: `{ "message": "If that email has an account, a reset link is on its way" }`

The answer is the same when the email has no account. Error: `400` missing email.

### POST /auth/reset-password

`token` comes from the link in the email. It works once, for 30 minutes.

```json
{ "token": "3f9a...", "password": "a-new-password" }
```

**200**: `{ "message": "Your password was changed" }`. Older login tokens stop working.
Error: `400` password too short, or link expired or already used.

The `/auth` routes above share a limit of 30 requests per 15 minutes. After that they answer `429`.

### GET /auth/me

**200**: `{ "user": { ... } }`

## Tickets

### GET /tickets

All query options can be left out.

| Option | Values |
| --- | --- |
| `status` | `Open`, `Pending`, `Closed` |
| `priority` | `Low`, `Medium`, `High` |
| `search` | Part of the subject, or a ticket number |
| `page` | Starts at 1, with 10 tickets per page |

Example: `/tickets?status=Open&priority=High&page=1`

**200**

```json
{
  "tickets": [
    {
      "_id": "665f...",
      "number": 1001,
      "subject": "Printer prints blank pages",
      "priority": "Low",
      "status": "Open",
      "createdBy": { "_id": "665e...", "name": "Esha" },
      "replyCount": 2,
      "createdAt": "2026-12-23T09:00:00.000Z",
      "updatedAt": "2026-12-23T09:30:00.000Z"
    }
  ],
  "page": 1,
  "pages": 1,
  "total": 1
}
```

### GET /tickets/stats

**200**: `{ "Open": 2, "Pending": 1, "Closed": 1 }`

### POST /tickets

```json
{ "subject": "Printer prints blank pages", "description": "Since this morning.", "priority": "Low" }
```

`priority` is `Medium` when left out. **201**: `{ "ticket": { ... } }`. Error: `400` invalid input.

### GET /tickets/:id

**200**: `{ "ticket": { ... } }` with `description` and `replies`. Error: `404` not found, or not yours.

### PATCH /tickets/:id/status

```json
{ "status": "Closed" }
```

**200**: the updated ticket. Errors: `400` unknown status, `403` not an agent, `404` not found.

### POST /tickets/:id/replies

```json
{ "message": "The cartridge has been replaced." }
```

**201**: the updated ticket. An agent reply sets it to `Pending`; a customer reply sets it to `Open`.
Errors: `400` empty message, `404` not found, `409` ticket is closed.

### DELETE /tickets/:id

Users can delete only their own tickets. Agents can delete any ticket. This cannot be undone.

**200**: `{ "message": "Ticket 1001 was deleted" }`. Error: `404` not found, or not yours.
