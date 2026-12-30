import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import GitHubLogo from "@/components/GitHubLogo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { APP_TITLE, REPO_URL } from "@/const";
import { stockfishClient } from "@/services/stockfishClient";
import { ChessComGame } from "@/types/chess";
import { accuracyByMoveNumber, summarizeAccuracy } from "@/utils/accuracyStats";

const GAME_LIMITS = [20, 100, 500, Infinity];

const formatPercent = (value: number | null) =>
  value === null ? "-" : `${value.toFixed(1)}%`;

const formatMegabytes = (bytes = 0) => `${Math.round(bytes / 1e6)} MB`;

function formatDuration(ms: number): string {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 1) return "less than a minute";
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export default function AccuracyStats({ games }: { games: ChessComGame[] }) {
  const { results } = useSyncExternalStore(
    stockfishClient.subscribe,
    stockfishClient.getState
  );

  const rows = useMemo(
    () => [
      {
        source: "Chess.com",
        ...summarizeAccuracy(games, game => game.accuracies),
      },
      {
        source: "Stockfish",
        ...summarizeAccuracy(games, game => results.get(game.url)),
      },
    ],
    [games, results]
  );
  const byMove = useMemo(
    () => accuracyByMoveNumber(games, results),
    [games, results]
  );

  // Sources without results show question marks, to invite people to get them
  return (
    <Card>
      <CardHeader>
        <CardTitle>Accuracy Statistics</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm max-[374px]:text-[11px] max-[374px]:[&_td]:px-0.5 max-[374px]:[&_th]:px-0.5 [&_td]:px-1 [&_td]:py-2 [&_th]:px-1 [&_th]:py-2 sm:[&_td]:px-2 sm:[&_th]:px-2">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left p-2">Source</th>
                <th className="text-right p-2">Games</th>
                <th className="text-right p-2">Overall</th>
                <th className="text-right p-2">
                  <span className="hidden sm:inline">In </span>
                  <span className="capitalize sm:normal-case">wins</span>
                </th>
                <th className="text-right p-2">
                  <span className="hidden sm:inline">In </span>
                  <span className="capitalize sm:normal-case">draws</span>
                </th>
                <th className="text-right p-2">
                  <span className="hidden sm:inline">In </span>
                  <span className="capitalize sm:normal-case">losses</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.source} className="border-b border-border/50">
                  <td className="p-2">{row.source}</td>
                  <td className="text-right p-2">{row.games || "?"}</td>
                  <td className="text-right p-2 font-semibold">
                    {row.games ? formatPercent(row.overall) : "?"}
                  </td>
                  <td className="text-right p-2 text-green-600 dark:text-green-400">
                    {row.games ? formatPercent(row.wins) : "?"}
                  </td>
                  <td className="text-right p-2 text-yellow-600 dark:text-yellow-400">
                    {row.games ? formatPercent(row.draws) : "?"}
                  </td>
                  <td className="text-right p-2 text-red-600 dark:text-red-400">
                    {row.games ? formatPercent(row.losses) : "?"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <StockfishControls games={games} />

        {byMove.length > 1 && (
          <div>
            <h4 className="text-sm font-semibold mb-4">
              Accuracy by move number (Stockfish)
            </h4>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={byMove}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="moveNumber"
                  stroke="var(--muted-foreground)"
                  height={50}
                  label={{ value: "Move number", position: "insideBottom" }}
                />
                <YAxis
                  stroke="var(--muted-foreground)"
                  domain={[(min: number) => Math.floor(min / 10) * 10, 100]}
                  label={{
                    value: "Accuracy (%)",
                    angle: -90,
                    position: "insideLeft",
                  }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    border: "1px solid var(--border)",
                  }}
                  labelFormatter={move => `Move ${move}`}
                  formatter={(value: number) => `${value.toFixed(1)}%`}
                />
                <Line
                  dataKey="accuracy"
                  name="Accuracy"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function StockfishControls({ games }: { games: ChessComGame[] }) {
  const { status, results, run, error } = useSyncExternalStore(
    stockfishClient.subscribe,
    stockfishClient.getState
  );
  const [limit, setLimit] = useState(GAME_LIMITS[0]);

  useEffect(() => {
    void stockfishClient.refresh();
  }, []);

  if (status === null) return null;

  if (status === "unavailable") {
    return (
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <p className="text-muted-foreground">
          Want the accuracy of all your games? Install {APP_TITLE} on your
          computer and analyze them with Stockfish, for free.
        </p>
        <Button
          variant="outline"
          className="h-11 w-full sm:h-9 sm:w-auto"
          asChild
        >
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
            <GitHubLogo className="size-4" />
            Get it on GitHub
          </a>
        </Button>
      </div>
    );
  }

  if (status.state === "installing") {
    const { downloadedBytes = 0, downloadSize = 1 } = status;
    return (
      <div className="space-y-2 text-sm text-muted-foreground">
        <p>
          {downloadedBytes < downloadSize * 0.99
            ? `Downloading Stockfish: ${formatMegabytes(downloadedBytes)} of ${formatMegabytes(downloadSize)}`
            : "Installing Stockfish..."}
        </p>
        <Progress
          value={Math.min(100, (downloadedBytes / downloadSize) * 100)}
        />
      </div>
    );
  }

  if (status.state === "missing") {
    return (
      <div className="space-y-3 text-sm">
        {status.error && (
          <p className="text-destructive">
            Could not install Stockfish: {status.error}
          </p>
        )}
        {status.canInstall ? (
          <>
            <p className="text-muted-foreground">
              Stockfish is not installed. It will be downloaded from its
              official GitHub page into this project&apos;s folder.
            </p>
            <Button onClick={() => void stockfishClient.install()}>
              Download and install Stockfish (
              {formatMegabytes(status.downloadSize)})
            </Button>
          </>
        ) : (
          <p className="text-muted-foreground">
            Install Stockfish on this computer and reload the page.
          </p>
        )}
      </div>
    );
  }

  if (run) {
    const elapsed = Date.now() - run.startedAt;
    const remaining = (elapsed / run.done) * (run.total - run.done);
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
          <span>
            Analyzing games: {run.done}/{run.total}
            {run.done > 0 && ` (${formatDuration(remaining)} left)`}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => stockfishClient.stop()}
          >
            Stop
          </Button>
        </div>
        <Progress value={(run.done / run.total) * 100} />
      </div>
    );
  }

  const pending = games
    .filter(game => !results.has(game.url))
    .sort((a, b) => b.end_time - a.end_time);

  return (
    <div className="space-y-3 text-sm">
      {error && <p className="text-destructive">Analysis stopped: {error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Games to analyze"
          value={limit}
          onChange={event => setLimit(Number(event.target.value))}
          className="h-9 rounded-md border border-border bg-card px-3"
        >
          {GAME_LIMITS.map(value => (
            <option key={value} value={value}>
              {value === Infinity ? "All games" : `Latest ${value} games`}
            </option>
          ))}
        </select>
        <Button
          disabled={pending.length === 0}
          onClick={() => void stockfishClient.analyze(pending.slice(0, limit))}
        >
          Analyze with Stockfish
        </Button>
        <span className="text-muted-foreground">
          {status.engine} · {pending.length} games not analyzed yet
        </span>
      </div>
    </div>
  );
}
