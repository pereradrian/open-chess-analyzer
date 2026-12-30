# OpenChessStats

**[Try it live](https://open-chess-stats.oddkernel.com)**: enter any Chess.com username, nothing to install. The live version does not include the Stockfish analysis, which runs on your own computer.

Detailed statistics of your whole [Chess.com](https://www.chess.com) history, in your browser. Enter a username and the app downloads the public games and shows:

- Wins, draws and losses by color, and how they change over time
- Your rating compared with your opponents'
- How your games end: checkmate, resignation, time...
- Results by opponent rating
- Results by opening, in a sortable table
- Accuracy in wins, draws and losses, and by move number

Everything is available for all your games together or by time control (bullet, blitz, rapid and daily), and can be exported to PDF.

There is no account and no tracking: your browser gets the games straight from Chess.com's public API, and any analysis runs on your computer.

The games are saved in your browser, so a player you already opened loads at once and only new games are downloaded. You can switch between saved players, and delete them under **Manage**.

You can also install it like any other app, on a phone or a computer: press **Install** at the top, or in Safari choose **Share** and then **Add to Home Screen**. It opens without a connection, with the players you have saved.

## Getting started

```bash
git clone https://github.com/pereradrian/open-chess-stats.git
cd open-chess-stats
```

On Linux or macOS:

```bash
./bin/start.sh
```

On Windows, double-click `bin\start.bat` or run it from a terminal.

Then open <http://localhost:3000>.

The script asks before installing anything that is missing: Node.js, [pnpm](https://pnpm.io) and the project's dependencies. On Linux and macOS it all goes inside the project folder; on Windows, Node.js is installed with winget. Add `--yes` to skip the questions.

## Accuracy with Stockfish

Chess.com only provides the accuracy of games that were reviewed there. For the rest, the app can use [Stockfish](https://stockfishchess.org) on your computer: go to **Accuracy Statistics**, press **Download and install Stockfish**, and choose how many games to analyze.

- The official build is downloaded from GitHub, checked, and kept in `.local/stockfish`. If you already have Stockfish installed, that one is used instead.
- It takes a second or two per game, using half of your processor's threads. Results are saved, so each game is only analyzed once.
- Accuracy is calculated with the [method published by Lichess](https://lichess.org/page/accuracy), so it does not match Chess.com's numbers exactly.

## Sharing it with other people

To let others open the app without them using your computer's power, turn the analysis off:

```bash
HOST=0.0.0.0 ./bin/start.sh --no-stockfish
```

Everything else works the same, because it runs in each visitor's browser. The accuracy section links to this page instead, so they can install the app themselves.

To host it on a server, the `Dockerfile` builds a version with only the static files, without Stockfish:

```bash
docker build -t open-chess-stats .
docker run --rm -p 8080:5330 open-chess-stats
```

## Settings

Set these environment variables before starting the app:

| Variable          | Default            | Use                                                                          |
| ----------------- | ------------------ | ---------------------------------------------------------------------------- |
| `PORT`            | `3000`             | Port of the app                                                              |
| `HOST`            | `localhost`        | Use `0.0.0.0` to open the app from other devices, which cannot use Stockfish |
| `STOCKFISH`       |                    | Set to `off` to disable the analysis, like `--no-stockfish`                  |
| `STOCKFISH_PATH`  |                    | Use a specific Stockfish program                                             |
| `STOCKFISH_NODES` | `20000`            | Positions searched per move: higher is more precise, and slower              |
| `STOCKFISH_DIR`   | `.local/stockfish` | Where Stockfish and its results are kept                                     |

## Development

You need Node.js 22.13 or newer and pnpm.

```bash
pnpm install
pnpm dev
```

| Command         | Use                                              |
| --------------- | ------------------------------------------------ |
| `pnpm dev`      | Start the app, reloading when the client changes |
| `pnpm build`    | Build the client and the server into `dist/`     |
| `pnpm start`    | Start the built app                              |
| `pnpm check`    | Check types                                      |
| `pnpm lint`     | Check code style                                 |
| `pnpm test`     | Run the tests                                    |
| `pnpm test:e2e` | Run the browser tests on the built app           |
| `pnpm format`   | Format the code                                  |
| `pnpm verify`   | Run every check, as in a pull request            |

| Folder             | Contents                                                        |
| ------------------ | --------------------------------------------------------------- |
| `e2e/`             | Browser tests                                                   |
| `client/`          | The app: React, TypeScript, Tailwind CSS and Recharts           |
| `server/`          | Express server: serves the app, and installs and runs Stockfish |
| `shared/`          | Types used by both                                              |
| `attached_assets/` | Openings database                                               |
| `py/`              | Optional script to download a player's games as PGN files       |
| `bin/`             | Start scripts                                                   |
| `deploy/`          | Configuration of the live version                               |

### Downloading PGN files

`py/download_chess_pgns.py` saves all the games of a player in `output/`. The app does not need it.

```bash
pip install -r py/requirements.txt
python py/download_chess_pgns.py USERNAME
```

## Contributing

Issues and pull requests are welcome: [CONTRIBUTING.md](CONTRIBUTING.md) explains how to start and what is checked. To report a security problem, see [SECURITY.md](SECURITY.md).

## License and credits

[MIT](LICENSE).

- Openings database: [eco.json](https://github.com/JeffML/eco.json), MIT ([license](attached_assets/LICENSE)).
- [Stockfish](https://github.com/official-stockfish/Stockfish) is a separate program under the GPL v3. It is not included in this repository.

This project is not affiliated with Chess.com, Lichess or Stockfish.
