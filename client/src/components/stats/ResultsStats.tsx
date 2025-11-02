import { useState, useMemo } from "react";
import { ChessComGame, FilterOptions } from "@/types/chess";
import { StatsCalculator, TotalMatchesStats } from "@/utils/statsCalculator";
import StatsBase from "./StatsBase";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';


export default function ResultsStats( {totalMatchesStats} : {totalMatchesStats: TotalMatchesStats} ) {
  const domainWinRatePadding = 0.05;
  const domainRatingPadding = 0.01;
  return (
    <StatsBase
      title="Global results"
      description="Wins, draws and losses by color."
      showColorFilters={true}
      showResultFilters={true}
    >
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {
            [
              {
                key: 'win',
                classNameParent: "p-4 bg-green-500/10 border border-green-500/20 rounded-lg",
                classNameChild: "text-3xl font-bold text-green-600 dark:text-green-400",
                label: 'Win' },
              { 
                key: 'draw',
                classNameParent: "p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg",
                classNameChild: "text-3xl font-bold text-yellow-600 dark:text-yellow-400",
                label: 'Draw'
              },
              { 
                key: 'loss',
                classNameParent: "p-4 bg-red-500/10 border border-red-500/20 rounded-lg",
                classNameChild: "text-3xl font-bold text-red-600 dark:text-red-400",
                label: 'Loss'
              },
            ].map(({ key, classNameParent, classNameChild, label }) => {
              return (
                
              <div key={key} className={classNameParent}>
                <div className="text-sm text-muted-foreground mb-1">{label}</div>
                <div className={classNameChild}>
                  {totalMatchesStats.getTotalByResult(key)}
                </div>
                <div className="text-sm text-muted-foreground mt-2">
                  {(totalMatchesStats.getRateByResult(key) * 100.0).toFixed(1)} % of total
                </div>
                {
                  (['white', 'black'] as const).map(color => {
                    return <div key={`${color}-${key}`} className="text-xs text-muted-foreground mt-1">
                    {color}: {totalMatchesStats.getTotalAsColorByResult(color, key)} ({(totalMatchesStats.getRateAsColorByResult(color, key) * 100).toFixed(1)}%)
                  </div>
                  })
                }
              </div>
              )
            })
          }

        </div>

        {/* Evolution Chart */}
        <div>
          <h4 className="text-sm font-semibold mb-4">Temporal evolution</h4>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={totalMatchesStats.evolutionData.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis 
                dataKey="gameNumber" 
                label={{ value: 'Game number', position: 'insideBottom', offset: -5 }}
                tick={{ fill: "rgb(128, 128, 128)" }}
                stroke="rgb(128, 128, 128)"
              />
              <YAxis 
                label={{ value: 'Percentage (%)', angle: -90, position: 'insideLeft' }}
                tickFormatter={(value) => value.toFixed(0)}
                domain={[
                  totalMatchesStats.evolutionData.minRate * (1.0 - domainWinRatePadding),
                  totalMatchesStats.evolutionData.maxRate * (1.0 + domainWinRatePadding)
                ]}
                tick={{ fill: "rgb(128, 128, 128)" }}
                stroke="rgb(128, 128, 128)"
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))', 
                  border: '1px solid hsl(var(--border))' 
                }}
                formatter={(value: number) => value.toFixed(1) + "%"} 
              />
              <Legend />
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
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={totalMatchesStats.evolutionData.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis 
                dataKey="gameNumber" 
                label={{ value: 'Game number', position: 'insideBottom', offset: -5 }}
                tickFormatter={(value) => value.toFixed(0)}
                tick={{ fill: "rgb(128, 128, 128)" }}
                stroke="rgb(128, 128, 128)"
              />
              <YAxis 
                label={{ value: 'Rating (ELO)', angle: -90, position: 'insideLeft' }}
                domain={[
                  totalMatchesStats.evolutionData.minRating * (1.0 - domainRatingPadding),
                  totalMatchesStats.evolutionData.maxRating * (1.0 + domainRatingPadding)
                ]}
                tickFormatter={(value) => value.toFixed(0)}
                tick={{ fill: "rgb(128, 128, 128)" }}
                stroke="rgb(128, 128, 128)"
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))', 
                  border: '1px solid hsl(var(--border))' 
                }}
                formatter={(value: number) => value.toFixed(0)} 
              />
              <Legend />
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
