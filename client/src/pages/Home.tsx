import { lazy, Suspense, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Crown,
  Zap,
  Clock,
  Calendar,
  AlertCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { APP_TITLE, ENABLE_ZIP_UPLOAD } from "@/const";
import { useGameAnalysis } from "@/hooks/useGameAnalysis";
import { usePdfExport } from "@/hooks/usePdfExport";
import { downloadPgns } from "@/utils/downloadPgns";
import { formatTimeAgo } from "@/utils/format";
import InstallButton from "@/components/InstallButton";
import SavedPlayers from "@/components/SavedPlayers";

// Loaded with the first games: the charts are a big part of the app
const GameTypeStats = lazy(() => import("@/components/GameTypeStats"));

const TABS = [
  { value: "all", label: "All", Icon: null },
  { value: "bullet", label: "Bullet", Icon: Zap },
  { value: "blitz", label: "Blitz", Icon: Clock },
  { value: "rapid", label: "Rapid", Icon: Crown },
  { value: "daily", label: "Daily", Icon: Calendar },
] as const;

export default function Home() {
  const [username, setUsername] = useState("");
  const [loadMode, setLoadMode] = useState<"username" | "zip">("username");
  const {
    games,
    player,
    players,
    progress,
    updating,
    notice,
    error,
    openPlayer,
    updatePlayer,
    deleteGames,
    loadFromZip,
    getGamesByTimeClass,
  } = useGameAnalysis();
  const { exportToPdf, exporting, progress: exportProgress } = usePdfExport();

  const handleLoadGames = async () => {
    if (!username.trim()) return;
    await openPlayer(username.trim());
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".zip")) {
      alert("Please select a ZIP file");
      return;
    }

    await loadFromZip(file);
  };

  const isLoading = progress.stage === "fetching";
  const gamesLoaded = games.length > 0;

  const allGames = games;
  const gamesByTimeClass = useMemo(
    () => ({
      bullet: getGamesByTimeClass("bullet"),
      blitz: getGamesByTimeClass("blitz"),
      rapid: getGamesByTimeClass("rapid"),
      daily: getGamesByTimeClass("daily"),
    }),
    [getGamesByTimeClass]
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container flex items-center justify-between gap-2 py-4 sm:py-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-2 sm:gap-3">
              <Crown className="w-7 h-7 sm:w-8 sm:h-8 text-primary" />
              {APP_TITLE}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">
              Analyze your Chess.com games in depth
            </p>
          </div>
          <InstallButton />
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-4 sm:py-8">
        {/* Input Section */}
        <Card className="mb-4 sm:mb-8">
          <CardHeader>
            <CardTitle>Load Games</CardTitle>
            <CardDescription>
              Enter your Chess.com username to analyze your game history
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Mode Selector */}
            {ENABLE_ZIP_UPLOAD && (
              <div className="flex gap-2 mb-4">
                <Button
                  variant={loadMode === "username" ? "default" : "outline"}
                  onClick={() => setLoadMode("username")}
                  className="flex-1"
                >
                  Chess.com username
                </Button>
                <Button
                  variant={loadMode === "zip" ? "default" : "outline"}
                  onClick={() => setLoadMode("zip")}
                  className="flex-1"
                >
                  Load ZIP with PGNs
                </Button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 mb-4 sm:flex sm:flex-wrap sm:gap-4">
              {loadMode === "username" ? (
                <>
                  <Input
                    placeholder="Chess.com username"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    onKeyDown={e =>
                      e.key === "Enter" && !isLoading && handleLoadGames()
                    }
                    className="col-span-2 h-11 sm:h-9 sm:flex-1 sm:min-w-48"
                    aria-label="Chess.com username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="go"
                    disabled={isLoading}
                  />
                  <Button
                    className="col-span-2 h-11 sm:h-9"
                    onClick={handleLoadGames}
                    disabled={isLoading || !username.trim()}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Loading...
                      </>
                    ) : (
                      "Analyze Games"
                    )}
                  </Button>
                </>
              ) : (
                <>
                  <Input
                    type="file"
                    accept=".zip"
                    onChange={handleFileUpload}
                    className="col-span-2 sm:flex-1 sm:min-w-48"
                    disabled={isLoading}
                  />
                  <Button
                    className="col-span-2"
                    onClick={() =>
                      document
                        .querySelector<HTMLInputElement>('input[type="file"]')
                        ?.click()
                    }
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      "Select ZIP"
                    )}
                  </Button>
                </>
              )}
              {gamesLoaded && (
                <Button
                  variant="outline"
                  className="h-11 sm:h-9"
                  onClick={() => downloadPgns(games)}
                >
                  Download PGNs
                </Button>
              )}
              {gamesLoaded && (
                <Button
                  variant="outline"
                  className="h-11 sm:h-9"
                  onClick={() =>
                    exportToPdf(
                      "stats-container",
                      `chess-analysis-${player?.name || "games"}.pdf`
                    )
                  }
                  disabled={exporting}
                >
                  {exporting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Exporting {exportProgress.toFixed(0)}%
                    </>
                  ) : (
                    "Export to PDF"
                  )}
                </Button>
              )}
            </div>

            <SavedPlayers
              players={players}
              currentId={player?.id}
              onOpen={name => {
                setUsername(name);
                openPlayer(name);
              }}
              onDelete={deleteGames}
            />

            {/* Progress Bar */}
            {isLoading && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    {progress.message}
                  </span>
                  {progress.totalSteps > 0 && (
                    <span className="text-muted-foreground">
                      {Math.round(
                        (progress.currentStep / progress.totalSteps) * 100
                      )}
                      %
                    </span>
                  )}
                </div>
                <Progress
                  value={
                    progress.totalSteps > 0
                      ? (progress.currentStep / progress.totalSteps) * 100
                      : 0
                  }
                />
              </div>
            )}

            {/* Success Message */}
            {progress.stage === "complete" && (
              <Alert>
                <AlertDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:gap-3">
                    <span className="text-green-600 dark:text-green-400">
                      ✓ {progress.message}
                    </span>
                    {player && (
                      <span role="status">
                        {updating
                          ? "Checking for new games..."
                          : [
                              notice,
                              player.updatedAt &&
                                `Updated ${formatTimeAgo(player.updatedAt)}`,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                      </span>
                    )}
                  </div>
                  {player && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        className="max-sm:h-11"
                        onClick={updatePlayer}
                        disabled={updating}
                      >
                        <RefreshCw className={updating ? "animate-spin" : ""} />
                        Update
                      </Button>
                      {!player.saved && (
                        <span className="w-full">
                          This browser could not save all the games, so they
                          will be downloaded again next time.
                        </span>
                      )}
                    </>
                  )}
                </AlertDescription>
              </Alert>
            )}

            {/* Error Message */}
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Tabs Section */}
        {gamesLoaded && (
          <Suspense
            fallback={<Loader2 className="w-8 h-8 mx-auto animate-spin" />}
          >
            <Tabs defaultValue="all" className="w-full">
              {/* Stays in view on phones, where the page is long */}
              <TabsList className="grid h-auto w-full grid-cols-5 max-sm:sticky max-sm:top-2 max-sm:z-20 max-sm:shadow-lg">
                {TABS.map(({ value, label, Icon }) => (
                  <TabsTrigger
                    key={value}
                    value={value}
                    className="flex-col gap-0 sm:h-7 sm:flex-row sm:gap-1.5"
                  >
                    {Icon && <Icon className="hidden sm:block" />}
                    {label}
                    <span className="text-xs font-normal opacity-80 sm:text-sm">
                      <span className="hidden sm:inline">(</span>
                      {
                        (value === "all" ? allGames : gamesByTimeClass[value])
                          .length
                      }
                      <span className="hidden sm:inline">)</span>
                    </span>
                  </TabsTrigger>
                ))}
              </TabsList>

              <TabsContent value="all" className="mt-2 sm:mt-4">
                <GameTypeStats games={allGames} timeClass="all" />
              </TabsContent>

              {(["bullet", "blitz", "rapid", "daily"] as const).map(
                timeClass => {
                  const timeClassGames = gamesByTimeClass[timeClass];
                  return (
                    <TabsContent
                      key={timeClass}
                      value={timeClass}
                      className="mt-2 sm:mt-4"
                    >
                      <GameTypeStats
                        games={timeClassGames}
                        timeClass={timeClass}
                      />
                    </TabsContent>
                  );
                }
              )}
            </Tabs>
          </Suspense>
        )}

        {/* Empty State */}
        {!gamesLoaded && !isLoading && (
          <Card className="mt-8">
            <CardContent className="flex flex-col items-center justify-center py-8 sm:py-16">
              <Crown className="w-16 h-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2">
                Start Your Analysis
              </h3>
              <p className="text-muted-foreground text-center max-w-md">
                Enter your Chess.com username above to load your games and see
                your statistics
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
