import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Crown, Zap, Clock, Calendar, AlertCircle, Loader2 } from "lucide-react";
import { APP_TITLE } from "@/const";
import { useGameAnalysis } from "@/hooks/useGameAnalysis";
import { usePdfExport } from "@/hooks/usePdfExport";
import GameTypeStats from "@/components/GameTypeStats";

export default function Home() {
  const [username, setUsername] = useState("");
  const [loadMode, setLoadMode] = useState<'username' | 'zip'>('username');
  const { games, progress, error, loadAndAnalyzeGames, loadFromZip, getGamesByTimeClass } = useGameAnalysis();
  const { exportToPdf, exporting, progress: exportProgress } = usePdfExport();

  const handleLoadGames = async () => {
    if (!username.trim()) return;
    await loadAndAnalyzeGames(username.trim(), false);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    if (!file.name.toLowerCase().endsWith('.zip')) {
      alert('Por favor selecciona un archivo ZIP');
      return;
    }
    
    await loadFromZip(file, false);
  };

  const isLoading = progress.stage === 'fetching' || progress.stage === 'analyzing';
  const gamesLoaded = games.length > 0;

  const allGames = games;
  const bulletGames = getGamesByTimeClass('bullet');
  const blitzGames = getGamesByTimeClass('blitz');
  const rapidGames = getGamesByTimeClass('rapid');
  const dailyGames = getGamesByTimeClass('daily');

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
            Analiza tus partidas de Chess.com con Stockfish y obtén estadísticas detalladas
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-8">
        {/* Input Section */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Cargar Partidas</CardTitle>
            <CardDescription>
              Ingresa tu nombre de usuario de Chess.com para analizar tu historial de partidas
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Mode Selector */}
            <div className="flex gap-2 mb-4">
              <Button
                variant={loadMode === 'username' ? 'default' : 'outline'}
                onClick={() => setLoadMode('username')}
                className="flex-1"
              >
                Usuario Chess.com
              </Button>
              <Button
                variant={loadMode === 'zip' ? 'default' : 'outline'}
                onClick={() => setLoadMode('zip')}
                className="flex-1"
              >
                Cargar ZIP con PGNs
              </Button>
            </div>

            <div className="flex gap-4 mb-4">
              {loadMode === 'username' ? (
                <>
                  <Input
                    placeholder="Nombre de usuario de Chess.com"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !isLoading && handleLoadGames()}
                    className="flex-1"
                    disabled={isLoading}
                  />
                  <Button 
                    onClick={handleLoadGames}
                    disabled={isLoading || !username.trim()}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Cargando...
                      </>
                    ) : (
                      "Analizar Partidas"
                    )}
                  </Button>
                </>
              ) : (
                <>
                  <Input
                    type="file"
                    accept=".zip"
                    onChange={handleFileUpload}
                    className="flex-1"
                    disabled={isLoading}
                  />
                  <Button 
                    onClick={() => document.querySelector<HTMLInputElement>('input[type="file"]')?.click()}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Procesando...
                      </>
                    ) : (
                      "Seleccionar ZIP"
                    )}
                  </Button>
                </>
              )}
              {gamesLoaded && (
                <Button 
                  variant="outline"
                  onClick={() => exportToPdf('stats-container', `chess-analysis-${username || 'partidas'}.pdf`)}
                  disabled={exporting}
                >
                  {exporting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Exportando {exportProgress.toFixed(0)}%
                    </>
                  ) : (
                    "Exportar a PDF"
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
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="all">
                Todas ({allGames.length})
              </TabsTrigger>
              <TabsTrigger value="bullet">
                <Zap className="w-4 h-4 mr-2" />
                Bullet ({bulletGames.length})
              </TabsTrigger>
              <TabsTrigger value="blitz">
                <Clock className="w-4 h-4 mr-2" />
                Blitz ({blitzGames.length})
              </TabsTrigger>
              <TabsTrigger value="rapid">
                <Crown className="w-4 h-4 mr-2" />
                Rapid ({rapidGames.length})
              </TabsTrigger>
              <TabsTrigger value="daily">
                <Calendar className="w-4 h-4 mr-2" />
                Daily ({dailyGames.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="mt-6">
              <GameTypeStats 
                games={allGames} 
                playerUsername={username} 
                timeClass="todas"
              />
            </TabsContent>

            {['bullet', 'blitz', 'rapid', 'daily'].map((timeClass) => {
              const timeClassGames = getGamesByTimeClass(timeClass);
              const icons = {
                bullet: Zap,
                blitz: Clock,
                rapid: Crown,
                daily: Calendar,
              };
              const Icon = icons[timeClass as keyof typeof icons];
              const titles = {
                bullet: 'Bullet',
                blitz: 'Blitz',
                rapid: 'Rapid',
                daily: 'Daily',
              };

              return (
                <TabsContent key={timeClass} value={timeClass} className="mt-6">
                  <GameTypeStats 
                    games={timeClassGames} 
                    playerUsername={username} 
                    timeClass={timeClass}
                  />
                </TabsContent>
              );
            })}
          </Tabs>
        )}

        {/* Empty State */}
        {!gamesLoaded && !isLoading && (
          <Card className="mt-8">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Crown className="w-16 h-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2">
                Comienza tu Análisis
              </h3>
              <p className="text-muted-foreground text-center max-w-md">
                Ingresa tu nombre de usuario de Chess.com arriba para cargar y analizar 
                todas tus partidas con el motor Stockfish
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
