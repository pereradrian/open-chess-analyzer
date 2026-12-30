import { useState, useMemo, useEffect } from "react";
import { ChessComGame, OpeningStats } from "@/types/chess";
import { openingAnalyzer } from "@/services/openingAnalyzer";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";

interface OpeningsTableProps {
  games: ChessComGame[];
}

type SortField =
  | "games"
  | "wins"
  | "losses"
  | "draws"
  | "winRate"
  | "winLossRate"
  | "averageAccuracy";
type SortDirection = "asc" | "desc";

// The wide ones do not fit on phones, which show those results under the name
const COLUMNS: { field: SortField; label: string; wide?: boolean }[] = [
  { field: "games", label: "Games" },
  { field: "wins", label: "Wins", wide: true },
  { field: "draws", label: "Draws", wide: true },
  { field: "losses", label: "Losses", wide: true },
  { field: "winRate", label: "Win %" },
  { field: "winLossRate", label: "Win / loss (%)", wide: true },
  { field: "averageAccuracy", label: "Accuracy" },
];

export default function OpeningsTable({ games }: OpeningsTableProps) {
  const [openings, setOpenings] = useState<OpeningStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [sortField, setSortField] = useState<SortField>("games");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  useEffect(() => {
    let cancelled = false;
    const loadOpenings = async () => {
      setLoading(true);
      setProgress(0);
      try {
        await openingAnalyzer.loadEcoData();
        const stats = await openingAnalyzer.analyzeOpenings(
          games,
          () => cancelled,
          setProgress
        );
        if (stats && !cancelled) setOpenings(stats);
      } catch (error) {
        console.error("Error loading openings:", error);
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

      if (sortDirection === "asc") {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });
  }, [openings, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return (
        <ArrowUpDown className="w-3 h-3 ml-0.5 shrink-0 sm:w-4 sm:h-4 sm:ml-1 opacity-30 max-sm:hidden" />
      );
    }
    return sortDirection === "asc" ? (
      <ArrowUp className="w-3 h-3 ml-0.5 shrink-0 sm:w-4 sm:h-4 sm:ml-1 text-primary" />
    ) : (
      <ArrowDown className="w-3 h-3 ml-0.5 shrink-0 sm:w-4 sm:h-4 sm:ml-1 text-primary" />
    );
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Openings Analysis</CardTitle>
          <CardDescription>
            Looking up the opening of each game: {Math.round(progress * 100)}%
          </CardDescription>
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
        <div
          className="max-h-[480px] overflow-auto [scrollbar-width:thin] [scrollbar-color:var(--muted-foreground)_transparent]"
          data-pdf-expand
        >
          <table className="w-full text-xs sm:text-sm max-[374px]:text-[11px] max-[374px]:[&_th_button]:px-0.5">
            <thead className="sticky top-0 z-10 bg-card shadow-[0_1px_0_var(--border)]">
              <tr>
                <th className="hidden text-left p-2 sm:table-cell">ECO</th>
                <th className="text-left py-2 sm:p-2">Name</th>
                {COLUMNS.map(({ field, label, wide }) => (
                  <th
                    key={field}
                    className={cn("p-0", wide && "hidden sm:table-cell")}
                    aria-sort={
                      sortField !== field
                        ? "none"
                        : sortDirection === "asc"
                          ? "ascending"
                          : "descending"
                    }
                  >
                    <button
                      type="button"
                      className="flex w-full items-center justify-end whitespace-nowrap px-1 py-3 hover:bg-muted/50 sm:p-2"
                      onClick={() => handleSort(field)}
                    >
                      {label}
                      <SortIcon field={field} />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedOpenings.map(opening => (
                <tr
                  key={opening.eco}
                  className="border-b border-border/50 hover:bg-muted/30"
                >
                  <td className="hidden p-2 font-mono text-xs sm:table-cell">
                    {opening.eco}
                  </td>
                  <td
                    className="py-2 pr-1 max-w-xs sm:p-2 sm:truncate"
                    title={opening.name}
                  >
                    {opening.name}
                    <div className="mt-0.5 whitespace-nowrap text-muted-foreground sm:hidden">
                      <span className="font-mono">{opening.eco}</span>
                      {" · "}
                      <span className="text-green-600 dark:text-green-400">
                        {opening.wins}W
                      </span>{" "}
                      <span className="text-yellow-600 dark:text-yellow-400">
                        {opening.draws}D
                      </span>{" "}
                      <span className="text-red-600 dark:text-red-400">
                        {opening.losses}L
                      </span>
                    </div>
                  </td>
                  <td className="text-right p-2">{opening.games}</td>
                  <td className="hidden text-right p-2 sm:table-cell text-green-600 dark:text-green-400">
                    {opening.wins}
                  </td>
                  <td className="hidden text-right p-2 sm:table-cell text-yellow-600 dark:text-yellow-400">
                    {opening.draws}
                  </td>
                  <td className="hidden text-right p-2 sm:table-cell text-red-600 dark:text-red-400">
                    {opening.losses}
                  </td>
                  <td className="text-right p-2 font-semibold">
                    {opening.winRate.toFixed(1)}%
                  </td>
                  <td className="hidden text-right p-2 font-semibold sm:table-cell">
                    {opening.winLossRate.toFixed(1)}%
                  </td>
                  <td className="text-right p-2">
                    {opening.averageAccuracy !== undefined
                      ? `${opening.averageAccuracy.toFixed(1)}%`
                      : "-"}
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
