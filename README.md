# My Multimedia Manager – frontend

React 19 + Vite app for keeping lists of books, movies and games. Users sign in with AWS Cognito;
data comes from the My Multimedia Manager API.

## Getting started

```bash
yarn install
yarn start   # http://localhost:3000
```

Before the first start create `.env.local` with the variables listed below (the file is git-ignored):

```bash
VITE_USER_POOL_ID=<cognito user pool id>
VITE_CLIENT_ID=<cognito app client id>
# VITE_API_URL=http://localhost:8080
```

The dev server runs on port 3000 because the backend's CORS setup allows that origin.

## Environment variables

| Variable            | Description                                       |
| ------------------- | ------------------------------------------------- |
| `VITE_USER_POOL_ID` | Cognito user pool ID                              |
| `VITE_CLIENT_ID`    | Cognito app client ID                             |
| `VITE_API_URL`      | API base URL. Defaults to `http://localhost:8080` |

## Scripts

| Command         | What it does                                 |
| --------------- | -------------------------------------------- |
| `yarn start`    | Dev server                                   |
| `yarn build`    | Production build into `build/`               |
| `yarn test`     | Run tests once (`yarn test:watch` to watch)  |
| `yarn coverage` | Tests with a coverage report in `coverage/`  |
| `yarn lint`     | ESLint                                       |
| `yarn format`   | Prettier (`yarn format:check` to only check) |

## Deployment

AWS Amplify builds and deploys the app using `amplify.yml`. Lint and tests run in `preBuild`,
so a failing check stops the deployment. The build output is `build/`.

Production values of the environment variables above (including `VITE_API_URL`) are set in the
Amplify console (Hosting → Environment variables), not in the repository. Vite reads them at build time.

## Tests

Vitest + React Testing Library + [MSW](https://mswjs.io). HTTP is mocked at the network level
(`src/test/server.js`), Cognito with `src/test/cognitoMock.js`. `src/App.test.jsx` covers the main
user flows end to end and is the safety net for refactoring `App.jsx`.

### E2E tests

`yarn e2e` runs Playwright (`e2e/`) against the **production build**, without a backend. It builds the app
into `build-e2e/`, serves it with `vite preview` on port 4173 and runs the tests in the installed Google Chrome.

- Cognito and the API are replaced in the browser (`e2e/support/fakeCognito.js`, `e2e/support/fakeApi.js`).
  The fake API keeps the lists in memory, seeded from `src/test/fixtures.js`. A test fails if the app
  calls an endpoint the fake API does not handle.
- The build points at `http://api.e2e.test`, a host that does not exist, so nothing can reach a real server.
- Amplify runs the tests in `preBuild` with Playwright's own Chromium (`CI=true`).
- `npx playwright test --ui` shows the tests step by step, `--headed` opens a visible browser.
