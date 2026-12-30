import { memo } from "react";
import { ChessComGame } from "@/types/chess";
import ResultsStats from "./stats/ResultsStats";
import EndReasonsChart from "./stats/EndReasonsChart";
import { StatsCalculator } from "@/utils/statsCalculator";
import OpponentRatingStats from "./stats/OpponentRatingStats";
import OpeningsTable from "./stats/OpeningsTable";
import AccuracyStats from "./stats/AccuracyStats";
import MoveTree from "./stats/MoveTree";
import { DISPLAY_MOVE_TREE } from '@/const';

interface GameTypeStatsProps {
  games: ChessComGame[];
  timeClass: string;
}

function GameTypeStats({ games, timeClass }: GameTypeStatsProps) {
  if (games.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">
          No {timeClass} games to show
        </p>
      </div>
    );
  }
  const totalMatchesStats = StatsCalculator.calculateEndReasons(games);
  return (
    <div className="space-y-4 sm:space-y-6" id="stats-container">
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
        <OpponentRatingStats games={games} />
      </div>

      {/* Openings Analysis */}
      <div data-pdf-section>
        <OpeningsTable games={games} />
      </div>

      {/* Move Tree */}
      {DISPLAY_MOVE_TREE && (
        <div data-pdf-section>
          <MoveTree games={games} maxDepth={12} minFrequency={0.05} />
        </div>
      )}

      {/* Accuracy Statistics */}
      <div data-pdf-section>
        <AccuracyStats games={games} />
      </div>
    </div>
  );
}

// Memoized so typing in the page's inputs does not recompute the statistics
export default memo(GameTypeStats);
