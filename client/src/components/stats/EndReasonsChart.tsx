import StatsBase from "./StatsBase";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { TotalMatchesStats } from "@/utils/statsCalculator";

const COLORS = {
  wins: ["#22c55e", "#16a34a", "#15803d", "#166534", "#14532d"],
  losses: ["#ef4444", "#dc2626", "#b91c1c", "#991b1b", "#7f1d1d"],
  draws: ["#eab308", "#ca8a04", "#a16207", "#854d0e", "#713f12"],
};

export default function EndReasonsChart({
  totalMatchesStats,
}: {
  totalMatchesStats: TotalMatchesStats;
}) {
  const renderPieChart = (data: any[], colors: string[], title: string) => {
    if (data.length === 0) return null;

    const chartData = data
      .map(item => ({
        name: item.reason,
        value: item.count,
        percentage: item.percentage,
      }))
      .sort((a, b) => b.value - a.value);

    return (
      <div>
        <h4 className="text-sm font-semibold mb-2 md:text-center">{title}</h4>
        {/* Chart beside its legend on phones, above it on larger screens */}
        <div className="flex items-center gap-4 md:flex-col">
          <div className="size-28 shrink-0 md:size-40">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={chartData} outerRadius="95%" dataKey="value">
                  {chartData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={colors[index % colors.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  allowEscapeViewBox={{ x: true, y: true }}
                  wrapperStyle={{ zIndex: 10 }}
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    border: "1px solid var(--border)",
                  }}
                  itemStyle={{ color: "var(--foreground)" }}
                  formatter={(value: number, name: string, entry) => [
                    `${value} (${entry.payload.percentage.toFixed(1)}%)`,
                    name,
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="min-w-0 flex-1 space-y-1 text-xs md:w-full md:max-w-56 md:text-sm">
            {chartData.map((entry, index) => (
              <li key={entry.name} className="flex items-baseline gap-2">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: colors[index % colors.length] }}
                />
                <span className="min-w-0 flex-1 first-letter:uppercase">
                  {entry.name}
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {entry.percentage.toFixed(1)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  };

  return (
    <StatsBase
      title="End reasons"
      description="Distribution of how games end"
      showColorFilters={true}
      showResultFilters={true}
    >
      <div className="space-y-8">
        {/* Global results */}
        <div>
          <h3 className="text-sm font-semibold mb-4">Global</h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { result: "win", chartColor: COLORS.wins, label: "Win" },
              { result: "draw", chartColor: COLORS.draws, label: "Draw" },
              { result: "loss", chartColor: COLORS.losses, label: "Loss" },
            ].map(({ result, chartColor, label }) => {
              const totalKey = totalMatchesStats.getTotalByResult(result);
              const percentage = (
                (totalKey / totalMatchesStats.getTotal()) *
                100.0
              ).toFixed(1);
              const reasons = totalMatchesStats.getReasonsDataByResult(result);

              return (
                <div key={`global-${result}`}>
                  {renderPieChart(
                    reasons,
                    chartColor,
                    `${label}: ${totalKey} (${percentage}%)`
                  )}
                </div>
              );
            })}
          </div>
        </div>
        {/* Results by color */}
        {(["white", "black"] as const).map(color => {
          const totalMatchesAsColor = totalMatchesStats.getTotalAsColor(color);
          const totalPercentage = (
            (totalMatchesAsColor / totalMatchesStats.getTotal()) *
            100
          ).toFixed(1);

          return (
            <div key={color}>
              <h3 className="text-sm font-semibold mb-4">
                As {color}: {`${totalMatchesAsColor} (${totalPercentage}%)`}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { result: "win", chartColor: COLORS.wins, label: "Win" },
                  { result: "draw", chartColor: COLORS.draws, label: "Draw" },
                  { result: "loss", chartColor: COLORS.losses, label: "Loss" },
                ].map(({ result, chartColor, label }) => {
                  const totalKey = totalMatchesStats.getTotalAsColorByResult(
                    color,
                    result
                  );
                  const percentage = (
                    (totalKey / totalMatchesAsColor) *
                    100.0
                  ).toFixed(1);
                  const reasons =
                    totalMatchesStats.getReasonsDataAsColorByResult(
                      color,
                      result
                    );

                  return (
                    <div key={`${color}-${result}`}>
                      {renderPieChart(
                        reasons,
                        chartColor,
                        `${label}: ${totalKey} (${percentage}%)`
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </StatsBase>
  );
}
