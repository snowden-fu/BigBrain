# Testing

Run all frontend checks from `frontend`:

```sh
yarn lint
yarn test
yarn build
```

## Component tests

The test suite covers distinct behaviours rather than visual variants of the same component:

- `Login`: failed authentication remains on-screen with a useful error.
- `Register`: all required account fields are submitted.
- `JoinGame`: a successful join stores the player identity.
- `Header`: logout clears local authentication.
- Empty dashboard: its primary call to action is keyboard/click operable.
- Results chart: labels, values, and units remain available as text.
- Question media: uploaded images include accessible alternative text.

Schema tests also cover legacy question normalisation, invalid imports, and speed-weighted scoring.

## UI happy path

`AdminHappyPath.test.jsx` drives the application through the required administrator flow with a stateful API mock:

1. Register.
2. Create a quiz.
3. Start its session.
4. Stop the session.
5. Open results.
6. Log out.
7. Log back in.

This test focuses on routing, application state, and user-visible controls. The backend smoke test is performed separately against the provided server because the backend must not be modified.
