import StatsBase from "./StatsBase";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { TotalMatchesStats } from "@/utils/statsCalculator";

const COLORS = {
  wins: ['#22c55e', '#16a34a', '#15803d', '#166534', '#14532d'],
  losses: ['#ef4444', '#dc2626', '#b91c1c', '#991b1b', '#7f1d1d'],
  draws: ['#eab308', '#ca8a04', '#a16207', '#854d0e', '#713f12'],
};


export default function EndReasonsChart( {totalMatchesStats} : {totalMatchesStats: TotalMatchesStats} ) {

  const renderPieChart = (data: any[], colors: string[], title: string) => {
    if (data.length === 0) return null;

    const chartData = data.map(item => ({
      name: item.reason,
      value: item.count,
      percentage: item.percentage,
    }))
    .sort((a, b) => b.value - a.value);

    return (
      <div className="flex-1 flex flex-col items-center justify-center">
        <h4 className="text-sm font-semibold mb-2 text-center">{title}</h4>
        <div className="w-full h-64 m-4">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart  margin={{ top: 16, right: 0, bottom: 16, left: 0 }}>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ percentage }) => `${percentage.toFixed(1)} %`}
              outerRadius={64}
              fill="#8884d8"
              dataKey="value"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{
                backgroundColor: 'hsl(var(--card))', 
                border: '1px solid hsl(var(--border))' 
              }}
              itemStyle={{ color: 'hsl(var(--foreground))' }}
              labelStyle={{ color: 'hsl(var(--foreground))' }}
              formatter={(value: number, name: string, entry: any) => {
                const percentage = entry?.payload?.[0]?.payload?.percentage ?? 0;
                return [`${value} (${percentage.toFixed(1)}%)`, name];
              }}
            />
            <Legend
              layout="horizontal"
              verticalAlign="bottom"
              align="center"
              wrapperStyle={{ height: '24px' }}
              />
          </PieChart>
        </ResponsiveContainer>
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
      <div className="grid grid-rows-2 gap-8">
          { /* Global results */}
          <div>
            <h3 className="text-sm font-semibold mb-4">Global</h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { result: 'win', chartColor: COLORS.wins, label: 'Win' },
                { result: 'draw', chartColor: COLORS.draws, label: 'Draw' },
                { result: 'loss', chartColor: COLORS.losses, label: 'Loss' },
              ].map(({ result, chartColor, label }) => {
                const totalKey = totalMatchesStats.getTotalByResult(result);
                const percentage = (totalKey / totalMatchesStats.getTotal() * 100.0).toFixed(1);
                const reasons = totalMatchesStats.getReasonsDataByResult(result);

                return (
                  <div key={`global-${result}`}>
                    {renderPieChart(
                      reasons,
                      chartColor,
                      `${label}: ${totalKey} (${percentage} %)`
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        { /* Results by color */}
        {(['white', 'black'] as const).map(color => {
          const totalMatchesAsColor = totalMatchesStats.getTotalAsColor(color)
          const totalPercentage = (totalMatchesAsColor / totalMatchesStats.getTotal() * 100).toFixed(1);

          return (
            <div key={color}>
              <h3 className="text-sm font-semibold mb-4">
                As {color}: {`${totalMatchesAsColor} (${totalPercentage} %)`}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { result: 'win', chartColor: COLORS.wins, label: 'Win' },
                  { result: 'draw', chartColor: COLORS.draws, label: 'Draw' },
                  { result: 'loss', chartColor: COLORS.losses, label: 'Loss' },
                ].map(({ result, chartColor, label }) => {
                  const totalKey = totalMatchesStats.getTotalAsColorByResult(color, result);
                  const percentage = ((totalKey / totalMatchesAsColor) * 100.0).toFixed(1);
                  const reasons = totalMatchesStats.getReasonsDataAsColorByResult(color, result);

                  return (
                    <div key={`${color}-${result}`}>
                      {renderPieChart(
                        reasons,
                        chartColor,
                        `${label}: ${totalKey} (${percentage} %)`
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
