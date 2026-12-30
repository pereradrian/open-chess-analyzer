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

Every change starts from an [issue](https://github.com/pereradrian/open-chess-stats/issues), so everybody knows what is being done and why.

1. **Issue.** Look for one, or open it: what is wrong or missing, and when it would be done. If there are several ways to do it, agree on one there before writing code.
2. **Assign it to yourself**, or comment that you are taking it, so nobody does the same work twice.
3. **Branch.** Create it from `master` with the number of the issue: `12-compare-accounts`. Without write access, work on a fork.
4. **Change**, with a test. Calculations go in unit tests next to the code (`*.test.ts`), and what the user does in browser tests (`e2e/`).
5. **Check it** with `pnpm verify`. `pnpm format` fixes the formatting.
6. **Pull request.** Write `Closes #12` in its description: the issue is linked, and closes when it is merged. Keep it to that issue. If you find something else on the way, open another one.

A pull request needs all its checks and one approval. Nobody can push to `master` directly.

Commit messages are in English and say what the commit does: "Add a Docker image". Your commit email becomes public; GitHub can [give you a private one](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address).

## What is checked

Every pull request runs these on GitHub, and needs all of them:

- It is linked to an issue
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
