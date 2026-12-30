# Contributing

## Getting started

You need Node.js 22.13 or newer (we use the version in `.node-version`) and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm exec playwright install chromium
pnpm dev
```

The [README](README.md#development) lists the commands and explains what is in each folder.

## Making a change

1. For anything big, comment on its [issue](https://github.com/pereradrian/open-chess-stats/issues) or open one first, so nobody does the same work twice.
2. Create a branch from `master`. Without write access, work on a fork.
3. Make the change, with a test. Calculations go in unit tests next to the code (`*.test.ts`), and what the user does in browser tests (`e2e/`).
4. Run `pnpm verify`. `pnpm format` fixes the formatting.
5. Open a pull request. Keep it to one subject: small ones are reviewed sooner.

Commit messages are in English and say what the commit does: "Add a Docker image". Your commit email becomes public; GitHub can [give you a private one](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address).

## What is checked

Every pull request runs these on GitHub, and needs all of them:

- Formatting, code style and types
- Unit tests, on the oldest Node.js supported and on ours
- Browser tests in Chromium, on a computer and a phone, in Firefox and in WebKit (Safari)
- The start scripts on Linux, macOS and Windows
- The Docker image

If a browser test fails, its report is at the bottom of the run's page, under **Artifacts**.

## Things to keep in mind

- **Stockfish never runs on the live version.** It uses each person's own computer, so the app has to work without it.
- **The browser talks only to Chess.com and to its own server.** No tracking and no other services; the live version's Content-Security-Policy blocks them.
- **Browser tests do not use the real Chess.com,** but the invented players in `e2e/chessCom.ts`.
- **Saved games outlive an update.** If you change what is stored in `client/src/services/gameStore.ts`, raise `DB_VERSION` and convert the existing data.
- **It is used on phones.** Check the change on a narrow screen (340 px).

## Releases

Merging does not publish anything: the maintainer deploys the live version by hand.
