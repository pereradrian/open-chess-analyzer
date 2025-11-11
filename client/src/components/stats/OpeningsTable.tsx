import { useState, useMemo, useEffect } from "react";
import { ChessComGame, OpeningStats } from "@/types/chess";
import { openingAnalyzer } from "@/services/openingAnalyzer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";

interface OpeningsTableProps {
  games: ChessComGame[];
  playerUsername: string;
}

type SortField = 'games' | 'wins' | 'losses' | 'draws' | 'winRate' | 'winLossRate' | 'averageAccuracy';
type SortDirection = 'asc' | 'desc';

export default function OpeningsTable({ games, playerUsername }: OpeningsTableProps) {
  const [openings, setOpenings] = useState<OpeningStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState<SortField>('games');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  useEffect(() => {
    const loadOpenings = async () => {
      setLoading(true);
      try {
        await openingAnalyzer.loadEcoData();
        const stats = openingAnalyzer.analyzeOpenings(games, playerUsername);
        setOpenings(stats);
      } catch (error) {
        console.error('Error loading openings:', error);
      } finally {
        setLoading(false);
      }
    };

    loadOpenings();
  }, [games, playerUsername]);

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
          <CardTitle>Análisis de Aperturas</CardTitle>
          <CardDescription>Cargando datos de aperturas...</CardDescription>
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
          <CardTitle>Análisis de Aperturas</CardTitle>
          <CardDescription>No se encontraron aperturas reconocidas</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Análisis de Aperturas</CardTitle>
        <CardDescription>
          Estadísticas por apertura según la Enciclopedia de Aperturas de Ajedrez (ECO)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left p-2">ECO</th>
                <th className="text-left p-2">Nombre</th>
                <th 
                  className="text-right p-2 cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort('games')}
                >
                  Partidas
                  <SortIcon field="games" />
                </th>
                <th 
                  className="text-right p-2 cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort('wins')}
                >
                  Victorias
                  <SortIcon field="wins" />
                </th>
                <th 
                  className="text-right p-2 cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort('draws')}
                >
                  Tablas
                  <SortIcon field="draws" />
                </th>
                <th 
                  className="text-right p-2 cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort('losses')}
                >
                  Derrotas
                  <SortIcon field="losses" />
                </th>
                <th 
                  className="text-right p-2 cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort('winRate')}
                >
                  % Victoria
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
                  Precisión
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

        <div className="mt-4 text-xs text-muted-foreground">
          <p>
            Mostrando {sortedOpenings.length} aperturas diferentes. 
            Haz clic en los encabezados de columna para ordenar.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
