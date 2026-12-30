import { lazy, Suspense, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Crown, Zap, Clock, Calendar, AlertCircle, Loader2 } from "lucide-react";
import { APP_TITLE, ENABLE_ZIP_UPLOAD } from "@/const";
import { useGameAnalysis } from "@/hooks/useGameAnalysis";
import { usePdfExport } from "@/hooks/usePdfExport";
import { downloadPgns } from "@/utils/downloadPgns";

// Loaded with the first games: the charts are a big part of the app
const GameTypeStats = lazy(() => import("@/components/GameTypeStats"));

export default function Home() {
  const [username, setUsername] = useState("");
  const [loadMode, setLoadMode] = useState<'username' | 'zip'>('username');
  const { games, progress, error, loadAndAnalyzeGames, loadFromZip, getGamesByTimeClass } = useGameAnalysis();
  const { exportToPdf, exporting, progress: exportProgress } = usePdfExport();

  const handleLoadGames = async () => {
    if (!username.trim()) return;
    await loadAndAnalyzeGames(username.trim());
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    if (!file.name.toLowerCase().endsWith('.zip')) {
      alert('Please select a ZIP file');
      return;
    }
    
    await loadFromZip(file);
  };

  const isLoading = progress.stage === 'fetching';
  const gamesLoaded = games.length > 0;

  const allGames = games;
  const gamesByTimeClass = useMemo(() => ({
    bullet: getGamesByTimeClass('bullet'),
    blitz: getGamesByTimeClass('blitz'),
    rapid: getGamesByTimeClass('rapid'),
    daily: getGamesByTimeClass('daily'),
  }), [getGamesByTimeClass]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container py-6">
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <Crown className="w-8 h-8 text-primary" />
            {APP_TITLE}
          </h1>
          <p className="text-muted-foreground mt-2">
            Analyze your Chess.com games in depth
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-8">
        {/* Input Section */}
        <Card className="mb-8">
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
                  variant={loadMode === 'username' ? 'default' : 'outline'}
                  onClick={() => setLoadMode('username')}
                  className="flex-1"
                >
                  Chess.com username
                </Button>
                <Button
                  variant={loadMode === 'zip' ? 'default' : 'outline'}
                  onClick={() => setLoadMode('zip')}
                  className="flex-1"
                >
                  Load ZIP with PGNs
                </Button>
              </div>
            )}

            <div className="flex flex-wrap gap-4 mb-4">
              {loadMode === 'username' ? (
                <>
                  <Input
                    placeholder="Chess.com username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !isLoading && handleLoadGames()}
                    className="flex-1 min-w-48"
                    disabled={isLoading}
                  />
                  <Button 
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
                    className="flex-1 min-w-48"
                    disabled={isLoading}
                  />
                  <Button 
                    onClick={() => document.querySelector<HTMLInputElement>('input[type="file"]')?.click()}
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
                <Button variant="outline" onClick={() => downloadPgns(games)}>
                  Download PGNs
                </Button>
              )}
              {gamesLoaded && (
                <Button 
                  variant="outline"
                  onClick={() => exportToPdf('stats-container', `chess-analysis-${username || 'games'}.pdf`)}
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

            {/* Progress Bar */}
            {isLoading && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{progress.message}</span>
                  <span className="text-muted-foreground">
                    {progress.currentStep}/{progress.totalSteps}
                  </span>
                </div>
                <Progress 
                  value={progress.totalSteps > 0 ? (progress.currentStep / progress.totalSteps) * 100 : 0} 
                />
              </div>
            )}

            {/* Success Message */}
            {progress.stage === 'complete' && (
              <Alert>
                <AlertDescription className="text-green-600 dark:text-green-400">
                  ✓ {progress.message}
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
          <Suspense fallback={<Loader2 className="w-8 h-8 mx-auto animate-spin" />}>
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="all">
                All ({allGames.length})
              </TabsTrigger>
              <TabsTrigger value="bullet">
                <Zap className="w-4 h-4 mr-2" />
                Bullet ({gamesByTimeClass.bullet.length})
              </TabsTrigger>
              <TabsTrigger value="blitz">
                <Clock className="w-4 h-4 mr-2" />
                Blitz ({gamesByTimeClass.blitz.length})
              </TabsTrigger>
              <TabsTrigger value="rapid">
                <Crown className="w-4 h-4 mr-2" />
                Rapid ({gamesByTimeClass.rapid.length})
              </TabsTrigger>
              <TabsTrigger value="daily">
                <Calendar className="w-4 h-4 mr-2" />
                Daily ({gamesByTimeClass.daily.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="mt-6">
              <GameTypeStats 
                games={allGames} 
                timeClass="all"
              />
            </TabsContent>

            {(['bullet', 'blitz', 'rapid', 'daily'] as const).map((timeClass) => {
              const timeClassGames = gamesByTimeClass[timeClass];
              return (
                <TabsContent key={timeClass} value={timeClass} className="mt-6">
                  <GameTypeStats 
                    games={timeClassGames} 
                    timeClass={timeClass}
                  />
                </TabsContent>
              );
            })}
          </Tabs>
          </Suspense>
        )}

        {/* Empty State */}
        {!gamesLoaded && !isLoading && (
          <Card className="mt-8">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Crown className="w-16 h-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2">
                Start Your Analysis
              </h3>
              <p className="text-muted-foreground text-center max-w-md">
                Enter your Chess.com username above to load your games 
                and see your statistics
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
