# Data Platform Frontend

This project uses [VueJS 3](https://vuejs.org/) with [Vite](https://vitejs.dev/) and [TailwindCSS](https://tailwindcss.com/).
For form validation [Vuelidate](https://vuelidate-next.netlify.app/) is used.

State management is done via [Pinia](https://pinia.vuejs.org/).

## Project setup

    npm install

### Before startup
You need to either have a local backend running and or use a cloud deployed backend.

Setup a .env file with following variables, e.g.:

    VITE_ROOT_API=http://localhost:3000

VITE_ROOT_API is the URL for the backend API, either on localhost or in the cloud.
### Compiles and hot-reloads for development

    npm run dev

## Production build (D2)

We run the app locally, so the production build is served on your own computer with Vite's preview server.

### 1. Set the backend URL

Copy `.env.example` to `.env` in the `frontend` folder:

    VITE_ROOT_API=http://localhost:3000

The API URL is read from `VITE_ROOT_API` (see `src/api/api.js`). Nothing is hard-coded to localhost.
Vite bakes this value in when you build, so if you change `.env`, run `npm run build` again.

### 2. Build

    npm install
    npm run build

This creates the `frontend/dist` folder. The build should finish with no errors.

### 3. Serve the build

Start the backend first (in `backend`: `node app.js`), then in `frontend`:

    npm run serve

Open http://localhost:5173. This is the production build, not the dev server.

`npm run serve` uses port 5173 on purpose: the backend only accepts requests from `CORS_ORIGIN`
(http://localhost:5173), so the production build must run on that same address.
Stop `npm run dev` first, because both use port 5173.

### Refreshing nested pages

The app uses HTML5 history routes like `/clientdetails/:id`. `npm run serve` (Vite preview) sends every
unknown path back to `index.html`, so refreshing a nested page loads the app instead of a 404.
No extra configuration is needed for local serving.

### Cross-platform note

Linux and most hosting servers treat file names as case-sensitive, but Windows does not.
Import paths must match the real file name exactly (for example `eventDetails.vue`, not `eventdetails.vue`),
or `npm run build` will pass on Windows and fail everywhere else.
