# Backend

This implementation is for NodeJS based on [Express](https://expressjs.com/) and [MongoDB](https://www.mongodb.com/) and uses [mongoose](https://mongoosejs.com/) as the ODM.

## Project setup

Install all dependencies.

    npm install

### Before startup

You need a MongoDB database (local or remote). We run MongoDB locally.

For grading, `backend/.env` is committed (and `backend/.env.example` shows the same settings with placeholder values) with a complete working configuration, so you usually don't need to make one.
It contains:

    MONGO_URL=             the Mongo URL connection string
    PORT=                  e.g. 3000
    ORG_ID=                the organization's id (24-character MongoDB ObjectId)
    JWT_SECRET=            used to sign and verify JWT tokens
    CORS_ORIGIN=           the frontend's URL, e.g. http://localhost:5173
    SEED_VIEWER_USERNAME=  viewer login created by db:init (default user)
    SEED_VIEWER_PASSWORD=  (default user)
    SEED_EDITOR_USERNAME=  editor login created by db:init (default admin)
    SEED_EDITOR_PASSWORD=  (default admin)

On Windows, use `127.0.0.1` instead of `localhost` in MONGO_URL.

Note: real credentials normally never go in a repo. They are committed here only so grading is reproducible.
They are course-project-only values and should be changed or disabled after grading.

### Initialize the database

Run:

    npm run db:init

This adds the starter data the app needs (script: `scripts/dbInit.js`). It **never deletes anything**:
it only creates what is missing, so running it again does not make duplicates.

- one organization whose `_id` matches `ORG_ID`
- the demo logins:

| Role | Username | Password |
| --- | --- | --- |
| Viewer | `user` | `user` |
| Editor | `admin` | `admin` |

- 15 sample clients, services, and events, with 3 events that have registered clients
- a second organization with a few records, for testing organization isolation
- the indexes the app relies on (unique username per org, lookups by org)

Passwords are hashed with bcrypt before they are saved. The two demo logins are always reset to the
passwords in `.env`, so they work after every run.

Before it connects, the script checks `.env`. If something is missing or wrong it lists the problem and
exits with an error code.

### Reset the database (deletes data)

    npm run db:reset

This **deletes every organization, user, client, service, and event**, then runs db:init on the empty database.
Only use it when you want a completely fresh start.

### Start the backend

    npm start

You should see `Server listening on port 3000` and `Database connection Success!`.

## Postman Documentation

More details about the API endpoints can be be found at <https://documenter.getpostman.com/view/25012176/2s9Y5Zv1xz>
