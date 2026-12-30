import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChessComGame } from "@/types/chess";
import { StatsCalculator } from "@/utils/statsCalculator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface OpponentRatingStatsProps {
  games: ChessComGame[];
}

const MODES = {
  rating: { button: 'Rating', axis: 'Opponent Rating' },
  difference: { button: '+/- Difference', axis: 'Opponent rating minus yours' },
};

export default function OpponentRatingStats({ games }: OpponentRatingStatsProps) {
  const [mode, setMode] = useState<keyof typeof MODES>('rating');
  const ratingStats = useMemo(() => {
    return StatsCalculator.calculateOpponentRatingStats(games, mode);
  }, [games, mode]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Results by Opponent Rating</CardTitle>
        <CardDescription>
          Performance against opponents of different levels
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex gap-2 mb-4" role="group" aria-label="Group opponents by">
          {(Object.keys(MODES) as (keyof typeof MODES)[]).map(key => (
            <Button
              key={key}
              size="sm"
              variant={mode === key ? 'default' : 'outline'}
              aria-pressed={mode === key}
              onClick={() => setMode(key)}
            >
              {MODES[key].button}
            </Button>
          ))}
        </div>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={ratingStats}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis 
              dataKey="ratingRange" 
              stroke="var(--muted-foreground)"
              height={50}
              label={{ value: MODES[mode].axis, position: 'insideBottom' }}
            />
            <YAxis 
              stroke="var(--muted-foreground)"
              label={{ value: 'Number of Games', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip 
              cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
              contentStyle={{ 
                backgroundColor: 'var(--card)', 
                border: '1px solid var(--border)' 
              }}
            />
            <Legend />
            <Bar dataKey="wins" stackId="a" fill="rgb(34, 197, 94)" name="Wins" />
            <Bar dataKey="draws" stackId="a" fill="rgb(234, 179, 8)" name="Draws" />
            <Bar dataKey="losses" stackId="a" fill="rgb(239, 68, 68)" name="Losses" />
          </BarChart>
        </ResponsiveContainer>

        {/* Summary Table */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left p-2">{MODES[mode].axis}</th>
                <th className="text-right p-2">Games</th>
                <th className="text-right p-2">Wins</th>
                <th className="text-right p-2">Draws</th>
                <th className="text-right p-2">Losses</th>
                <th className="text-right p-2">Win %</th>
              </tr>
            </thead>
            <tbody>
              {ratingStats.map((stat) => (
                <tr key={stat.ratingRange} className="border-b border-border/50">
                  <td className="p-2">{stat.ratingRange}</td>
                  <td className="text-right p-2">{stat.games}</td>
                  <td className="text-right p-2 text-green-600 dark:text-green-400">{stat.wins}</td>
                  <td className="text-right p-2 text-yellow-600 dark:text-yellow-400">{stat.draws}</td>
                  <td className="text-right p-2 text-red-600 dark:text-red-400">{stat.losses}</td>
                  <td className="text-right p-2 font-semibold">{stat.winRate.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
