# My Multimedia Manager – frontend

React 19 + Vite app for keeping lists of books, movies and games. Users sign in with AWS Cognito;
data comes from the My Multimedia Manager API.

## Getting started

```bash
yarn install
cp .env.example .env.local   # fill in the Cognito values
yarn start                   # http://localhost:3000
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

See `REFACTOR_PLAN.md` for the refactoring roadmap.
