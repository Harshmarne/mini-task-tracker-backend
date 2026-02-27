## Mini Task Tracker Backend

Backend API for a simple task tracker, built with **Node.js**, **TypeScript**, **Express**, **MongoDB (Mongoose)**, **Redis**, and **Jest**.

It supports user signup/login (JWT-based auth), CRUD operations on tasks for the logged-in user, Redis caching of the task list, and automated tests with in-memory MongoDB and mocked Redis.

### Tech stack

- Node.js + TypeScript
- Express
- MongoDB with Mongoose
- Redis
- JWT for authentication
- Jest, Supertest, mongodb-memory-server, redis-mock

### Getting started

#### 1. Install dependencies

```bash
npm install
```

#### 2. Configure environment

Create a `.env` file in the project root based on `.env.example`:

```bash
cp .env.example .env
```

Adjust values as needed (MongoDB URI, JWT secret, Redis URL, etc.).

#### 3. Run the development server

```bash
npm run dev
```

The API will start on the port specified in `.env` (default `4000`).

#### 4. Build and run production build

```bash
npm run build
npm start
```

### Running tests and coverage

Unit and integration tests use **Jest**, **Supertest**, **mongodb-memory-server**, and **redis-mock**.

```bash
npm test
```

To generate a coverage report (aim for ~70%+ as per assignment):

```bash
npm run test:coverage
```

Coverage output will be written to the `coverage` directory.

### API overview

All responses are JSON.

#### Auth

- **POST** `/api/auth/signup`
  - Body: `{ "name": string, "email": string, "password": string }`
  - Creates a new user (password is hashed) and returns `{ user, token }`.

- **POST** `/api/auth/login`
  - Body: `{ "email": string, "password": string }`
  - Authenticates an existing user and returns `{ user, token }`.

The token is a JWT signed with `JWT_SECRET`.

#### Authentication

For all task routes below, include the JWT in the `Authorization` header:

```http
Authorization: Bearer <token>
```

#### Tasks

- **GET** `/api/tasks`
  - Lists tasks for the logged-in user.
  - Optional query parameters:
    - `status`: `"pending"` or `"completed"`.
    - `dueDate`: ISO date string; returns tasks with `dueDate <= value`.
  - The result is cached per user (and filter combination) in Redis.

- **POST** `/api/tasks`
  - Body: `{ "title": string, "description"?: string, "status"?: "pending" | "completed", "dueDate"?: string }`
  - Creates a new task owned by the logged-in user.
  - On success, invalidates cached task lists for that user.

- **PUT** `/api/tasks/:id`
  - Updates fields of a task that belongs to the logged-in user.
  - Body may include any of: `title`, `description`, `status`, `dueDate`.
  - On success, invalidates cached task lists for that user.

- **DELETE** `/api/tasks/:id`
  - Deletes a task that belongs to the logged-in user.
  - On success, invalidates cached task lists for that user.

### Redis caching strategy

- `GET /api/tasks` first attempts to read from Redis using a per-user, per-filter key:
  - `tasks:user:<userId>:status:<statusOrAll>:due:<dueOrAny>`
- On cache miss, tasks are loaded from MongoDB, returned to the client, and written into Redis with a short TTL (e.g. 60 seconds).
- On task create, update, or delete, all `tasks:user:<userId>:*` keys are invalidated.

### Docker (optional)

If you use the optional Docker setup (see `Dockerfile` and `docker-compose.yml` if present), you can run:

```bash
docker-compose up --build
```

This will start the API, MongoDB, and Redis together.

