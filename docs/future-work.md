# Future Work

Tasks deliberately deferred, with what triggers each one. Move these to GitHub issues once the repos have remotes.

## Revisit deployed environments

**Now:** one shared `dev` environment; the backend services deploy to it with SST on merge to `main`, and `go-game-fe` with Amplify.

**Likely change:** follow the `backend-poker-timer` setup:

- Give each developer a personal SST stage, created and removed from the CLI.
- Have CI deploy `dev`, then `prod` after a reviewer approves.
- Add a dedicated backend for sign-in and tokens that holds Cognito tokens server-side and gives the browser a cookie. Same-origin cookies are sent on the WebSocket handshake, so the token no longer travels in the `$connect` query string.

**Trigger:** the first real users, or a second developer sharing `dev`.

**Revisits:** the Amplify hosting of `go-game-fe`, the Q30 token flow, and the Q23 items deferred until `prod` exists (release gate, two running major versions).
