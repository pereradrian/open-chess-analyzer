import { TotalMatchesStats } from "@/utils/statsCalculator";
import StatsBase from "./StatsBase";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useIsMobile } from "@/hooks/useMobile";

/** Round values covering the whole range, evenly spaced */
function getTicks(min: number, max: number): number[] {
  const step =
    [5, 10, 20, 50, 100, 200, 500].find(size => (max - min) / size <= 6) ??
    1000;
  const first = Math.floor(min / step);
  const count = Math.max(Math.ceil(max / step) - first, 1);
  return Array.from(
    { length: count + 1 },
    (_, index) => (first + index) * step
  );
}

export default function ResultsStats({
  totalMatchesStats,
}: {
  totalMatchesStats: TotalMatchesStats;
}) {
  const isMobile = useIsMobile();
  const chartHeight = isMobile ? 240 : 300;
  const { data, minRate, maxRate, minRating, maxRating } =
    totalMatchesStats.evolutionData;
  const rateTicks = getTicks(minRate, maxRate);
  const ratingTicks = getTicks(minRating, maxRating);
  return (
    <StatsBase
      title="Global results"
      description="Wins, draws and losses by color."
      showColorFilters={true}
      showResultFilters={true}
    >
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {[
            {
              key: "win",
              classNameParent:
                "p-2.5 sm:p-4 bg-green-500/10 border border-green-500/20 rounded-lg",
              classNameChild:
                "text-2xl sm:text-3xl font-bold text-green-600 dark:text-green-400",
              label: "Win",
            },
            {
              key: "draw",
              classNameParent:
                "p-2.5 sm:p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg",
              classNameChild:
                "text-2xl sm:text-3xl font-bold text-yellow-600 dark:text-yellow-400",
              label: "Draw",
            },
            {
              key: "loss",
              classNameParent:
                "p-2.5 sm:p-4 bg-red-500/10 border border-red-500/20 rounded-lg",
              classNameChild:
                "text-2xl sm:text-3xl font-bold text-red-600 dark:text-red-400",
              label: "Loss",
            },
          ].map(({ key, classNameParent, classNameChild, label }) => {
            return (
              <div key={key} className={classNameParent}>
                <div className="text-sm text-muted-foreground mb-1">
                  {label}
                </div>
                <div className={classNameChild}>
                  {totalMatchesStats.getTotalByResult(key)}
                </div>
                <div className="text-sm text-muted-foreground sm:mt-2">
                  {(totalMatchesStats.getRateByResult(key) * 100.0).toFixed(1)}%
                  <span className="hidden sm:inline"> of total</span>
                </div>
                {(["white", "black"] as const).map(color => {
                  return (
                    <div
                      key={`${color}-${key}`}
                      className="text-xs text-muted-foreground mt-1"
                    >
                      <span className="capitalize">{color}</span>:{" "}
                      {totalMatchesStats.getTotalAsColorByResult(color, key)}{" "}
                      <span className="whitespace-nowrap">
                        (
                        {(
                          totalMatchesStats.getRateAsColorByResult(color, key) *
                          100
                        ).toFixed(1)}
                        %)
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Evolution Chart */}
        <div>
          <h4 className="text-sm font-semibold mb-4">
            Win and loss rate over time (%)
          </h4>
          <ResponsiveContainer width="100%" height={chartHeight}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="gameNumber"
                label={{ value: "Game number", position: "insideBottom" }}
                height={50}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                stroke="var(--muted-foreground)"
              />
              <YAxis
                width={isMobile ? 36 : 60}
                label={
                  isMobile
                    ? undefined
                    : {
                        value: "Percentage (%)",
                        angle: -90,
                        position: "insideLeft",
                      }
                }
                tickFormatter={value => value.toFixed(0)}
                domain={[rateTicks[0], rateTicks[rateTicks.length - 1]]}
                ticks={rateTicks}
                interval={0}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                stroke="var(--muted-foreground)"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--card)",
                  border: "1px solid var(--border)",
                }}
                formatter={(value: number) => value.toFixed(1) + "%"}
              />
              <Legend wrapperStyle={{ fontSize: 14 }} />
              <Line
                type="monotone"
                dataKey="winRate"
                stroke="rgb(34, 197, 94)"
                name="Win Rate"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="lossRate"
                stroke="rgb(220, 38, 38)"
                name="Loss Rate"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div>
          <h4 className="text-sm font-semibold mb-4">Rating over time</h4>
          <ResponsiveContainer width="100%" height={chartHeight}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="gameNumber"
                label={{ value: "Game number", position: "insideBottom" }}
                height={50}
                tickFormatter={value => value.toFixed(0)}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                stroke="var(--muted-foreground)"
              />
              <YAxis
                width={isMobile ? 36 : 60}
                label={
                  isMobile
                    ? undefined
                    : {
                        value: "Rating (ELO)",
                        angle: -90,
                        position: "insideLeft",
                      }
                }
                domain={[ratingTicks[0], ratingTicks[ratingTicks.length - 1]]}
                ticks={ratingTicks}
                interval={0}
                tickFormatter={value => value.toFixed(0)}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                stroke="var(--muted-foreground)"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--card)",
                  border: "1px solid var(--border)",
                }}
                formatter={(value: number) => value.toFixed(0)}
              />
              <Legend wrapperStyle={{ fontSize: 14 }} />
              <Line
                type="monotone"
                dataKey="averageHeroRating"
                stroke="rgb(34, 197, 94)"
                name="Average rating"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="averageOpponentRating"
                stroke="rgb(220, 38, 38)"
                name="Average opponent rating"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </StatsBase>
  );
}
