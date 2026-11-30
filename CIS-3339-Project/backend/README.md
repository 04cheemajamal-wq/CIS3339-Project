# Backend

This implementation is for NodeJS based on [Express](https://expressjs.com/) and [MongoDB](https://www.mongodb.com/) and uses [mongoose](https://mongoosejs.com/) as the ODM.

## Project setup

Install all dependencies.

    npm install

### Before startup

You need a MongoDB database (local or remote). We run MongoDB locally.

Set up a `.env` file in the `backend` folder with the following variables: MONGO_URL, PORT, ORG_ID and JWT_SECRET

    MONGO_URL= the Mongo URL connection string, e.g. mongodb://127.0.0.1:27017/dataplatform
    PORT= e.g. 3000
    ORG_ID= the organization's id (24-character MongoDB ObjectId), e.g. 64e0380b3cc28d087655693b
    JWT_SECRET= any random string. It is used to sign and verify JWT tokens

On Windows, use `127.0.0.1` instead of `localhost` in MONGO_URL.

### Initialize the database

Run:

    npm run db:init

This wipes the database and fills it with the starter data the app needs (script: `scripts/dbInit.js`):

- one organization whose `_id` matches `ORG_ID`
- the demo logins:

| Role | Username | Password |
| --- | --- | --- |
| Viewer | `user` | `user` |
| Editor | `admin` | `admin` |

- 15 sample clients, services, and events, with 3 events that have registered clients
- a second organization with a few records, for testing organization isolation
- the indexes the app relies on (unique username per org, lookups by org)

Passwords are hashed with bcrypt by the script, so no manual setup or hash script is needed.
Running it again resets everything to the same starting data.

### Start the backend

    npm start

`npm start` uses nodemon. If you get `'nodemon' is not recognized`, run this instead:

    node app.js

You should see `Server listening on port 3000` and `Database connection Success!`.

## Postman Documentation

More details about the API endpoints can be be found at <https://documenter.getpostman.com/view/25012176/2s9Y5Zv1xz>
