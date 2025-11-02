import { useMemo } from "react";
import { ChessComGame } from "@/types/chess";
import { StatsCalculator } from "@/utils/statsCalculator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface OpponentRatingStatsProps {
  games: ChessComGame[];
  playerUsername: string;
}

export default function OpponentRatingStats({ games, playerUsername }: OpponentRatingStatsProps) {
  const ratingStats = useMemo(() => {
    return StatsCalculator.calculateOpponentRatingStats(games, playerUsername, 200);
  }, [games, playerUsername]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Resultados por Rating del Oponente</CardTitle>
        <CardDescription>
          Rendimiento contra oponentes de diferentes niveles
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={ratingStats}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis 
              dataKey="ratingRange" 
              stroke="hsl(var(--muted-foreground))"
              label={{ value: 'Rating del Oponente', position: 'insideBottom', offset: -5 }}
            />
            <YAxis 
              stroke="hsl(var(--muted-foreground))"
              label={{ value: 'Número de Partidas', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'hsl(var(--card))', 
                border: '1px solid hsl(var(--border))' 
              }}
            />
            <Legend />
            <Bar dataKey="wins" stackId="a" fill="rgb(34, 197, 94)" name="Victorias" />
            <Bar dataKey="draws" stackId="a" fill="rgb(234, 179, 8)" name="Tablas" />
            <Bar dataKey="losses" stackId="a" fill="rgb(239, 68, 68)" name="Derrotas" />
          </BarChart>
        </ResponsiveContainer>

        {/* Summary Table */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left p-2">Rating</th>
                <th className="text-right p-2">Partidas</th>
                <th className="text-right p-2">Victorias</th>
                <th className="text-right p-2">Tablas</th>
                <th className="text-right p-2">Derrotas</th>
                <th className="text-right p-2">% Victoria</th>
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
