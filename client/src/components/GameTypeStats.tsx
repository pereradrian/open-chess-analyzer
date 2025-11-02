import { ChessComGame } from "@/types/chess";
import ResultsStats from "./stats/ResultsStats";
import EndReasonsChart from "./stats/EndReasonsChart";
import { StatsCalculator } from "@/utils/statsCalculator";
import OpponentRatingStats from "./stats/OpponentRatingStats";
import OpeningsTable from "./stats/OpeningsTable";
import MoveTree from "./stats/MoveTree";
import { DISPLAY_MOVE_TREE } from '@shared/const';

interface GameTypeStatsProps {
  games: ChessComGame[];
  playerUsername: string;
  timeClass: string;
}

export default function GameTypeStats({ games, playerUsername, timeClass }: GameTypeStatsProps) {
  if (games.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">
          No hay partidas de tipo {timeClass} para mostrar
        </p>
      </div>
    );
  }
  const totalMatchesStats = StatsCalculator.calculateEndReasons(games);
  return (
    <div className="space-y-6" id="stats-container">
      {/* Results Statistics */}
      <div data-pdf-section>
        <ResultsStats totalMatchesStats={totalMatchesStats} />
      </div>

      {/* End Reasons Charts */}
      <div data-pdf-section>
        <EndReasonsChart totalMatchesStats={totalMatchesStats}/>
      </div>

      {/* Opponent Rating Statistics */}
      <div data-pdf-section>
        <OpponentRatingStats games={games} playerUsername={playerUsername} />
      </div>

      {/* Openings Analysis */}
      <div data-pdf-section>
        <OpeningsTable games={games} playerUsername={playerUsername} />
      </div>

      {/* Move Tree */}
      {DISPLAY_MOVE_TREE && (
        <div data-pdf-section>
          <MoveTree games={games} maxDepth={12} minFrequency={0.05} />
        </div>
      )}

      {/* Placeholder for Accuracy Stats */}
      <div className="p-8 border-2 border-dashed border-border rounded-lg text-center">
        <p className="text-muted-foreground">Estadísticas de Precisión</p>
        <p className="text-xs text-muted-foreground mt-2">
          (Requiere análisis con Stockfish - Próximamente)
        </p>
      </div>
    </div>
  );
}
