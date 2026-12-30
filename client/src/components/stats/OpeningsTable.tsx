import { useState, useMemo, useEffect } from "react";
import { ChessComGame, OpeningStats } from "@/types/chess";
import { openingAnalyzer } from "@/services/openingAnalyzer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";

interface OpeningsTableProps {
  games: ChessComGame[];
}

type SortField = 'games' | 'wins' | 'losses' | 'draws' | 'winRate' | 'winLossRate' | 'averageAccuracy';
type SortDirection = 'asc' | 'desc';

export default function OpeningsTable({ games }: OpeningsTableProps) {
  const [openings, setOpenings] = useState<OpeningStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState<SortField>('games');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  useEffect(() => {
    let cancelled = false;
    const loadOpenings = async () => {
      setLoading(true);
      try {
        await openingAnalyzer.loadEcoData();
        const stats = await openingAnalyzer.analyzeOpenings(games, () => cancelled);
        if (stats && !cancelled) setOpenings(stats);
      } catch (error) {
        console.error('Error loading openings:', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadOpenings();
    return () => {
      cancelled = true;
    };
  }, [games]);

  const sortedOpenings = useMemo(() => {
    return [...openings].sort((a, b) => {
      let aValue = a[sortField];
      let bValue = b[sortField];

      // Handle undefined values
      if (aValue === undefined) aValue = 0;
      if (bValue === undefined) bValue = 0;

      if (sortDirection === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });
  }, [openings, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-4 h-4 ml-1 inline opacity-30" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-4 h-4 ml-1 inline text-primary" />
    ) : (
      <ArrowDown className="w-4 h-4 ml-1 inline text-primary" />
    );
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Openings Analysis</CardTitle>
          <CardDescription>Loading openings data...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (openings.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Openings Analysis</CardTitle>
          <CardDescription>No recognized openings found</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Openings Analysis</CardTitle>
        <CardDescription>
          Statistics by opening according to the{" "}
          <a
            href="https://en.wikipedia.org/wiki/Encyclopaedia_of_Chess_Openings"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-foreground"
          >
            Encyclopaedia of Chess Openings (ECO)
          </a>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="max-h-[480px] overflow-auto [scrollbar-width:thin] [scrollbar-color:var(--muted-foreground)_transparent]" data-pdf-expand>
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-card shadow-[0_1px_0_var(--border)]">
              <tr>
                <th className="text-left p-2">ECO</th>
                <th className="text-left p-2">Name</th>
                <th 
                  className="text-right p-2 cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort('games')}
                >
                  Games
                  <SortIcon field="games" />
                </th>
                <th 
                  className="text-right p-2 cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort('wins')}
                >
                  Wins
                  <SortIcon field="wins" />
                </th>
                <th 
                  className="text-right p-2 cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort('draws')}
                >
                  Draws
                  <SortIcon field="draws" />
                </th>
                <th 
                  className="text-right p-2 cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort('losses')}
                >
                  Losses
                  <SortIcon field="losses" />
                </th>
                <th 
                  className="text-right p-2 cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort('winRate')}
                >
                  Win %
                  <SortIcon field="winRate" />
                </th>
                <th 
                  className="text-right p-2 cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort('winLossRate')}
                >
                  Win / loss (%)
                  <SortIcon field="winLossRate" />
                </th>
                <th 
                  className="text-right p-2 cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort('averageAccuracy')}
                >
                  Accuracy
                  <SortIcon field="averageAccuracy" />
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedOpenings.map((opening) => (
                <tr key={opening.eco} className="border-b border-border/50 hover:bg-muted/30">
                  <td className="p-2 font-mono text-xs">{opening.eco}</td>
                  <td className="p-2 max-w-xs truncate" title={opening.name}>
                    {opening.name}
                  </td>
                  <td className="text-right p-2">{opening.games}</td>
                  <td className="text-right p-2 text-green-600 dark:text-green-400">
                    {opening.wins}
                  </td>
                  <td className="text-right p-2 text-yellow-600 dark:text-yellow-400">
                    {opening.draws}
                  </td>
                  <td className="text-right p-2 text-red-600 dark:text-red-400">
                    {opening.losses}
                  </td>
                  <td className="text-right p-2 font-semibold">
                    {opening.winRate.toFixed(1)}%
                  </td>
                  <td className="text-right p-2 font-semibold">
                    {opening.winLossRate.toFixed(1)}%
                  </td>
                  <td className="text-right p-2">
                    {opening.averageAccuracy !== undefined 
                      ? `${opening.averageAccuracy.toFixed(1)}%` 
                      : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
