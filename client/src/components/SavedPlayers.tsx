import { useState } from "react";
import { Settings2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Player } from "@/services/playerGames";
import { cn } from "@/lib/utils";
import { formatMegabytes, formatTimeAgo } from "@/utils/format";

interface SavedPlayersProps {
  players: Player[];
  /** The player on screen */
  currentId?: string;
  onOpen: (_name: string) => void;
  /** Delete one player, or all of them without an id */
  onDelete: (_id?: string) => void;
}

const ALL = "all players";

/** Buttons to switch between the players whose games are already here */
export default function SavedPlayers({
  players,
  currentId,
  onOpen,
  onDelete,
}: SavedPlayersProps) {
  // What was pressed once: deleting takes a second press
  const [confirming, setConfirming] = useState<string | null>(null);

  if (players.length === 0) return null;

  const totalBytes = players.reduce((sum, player) => sum + player.bytes, 0);

  const deleteButton = (target: string, label: string, id?: string) => (
    <Button
      variant={confirming === target ? "destructive" : "outline"}
      size="sm"
      className="max-sm:h-11"
      aria-label={`${confirming === target ? "Confirm: delete" : "Delete"} ${id ?? ALL}`}
      onClick={() => {
        if (confirming === target) onDelete(id);
        setConfirming(confirming === target ? null : target);
      }}
    >
      <Trash2 />
      {confirming === target ? "Confirm" : label}
    </Button>
  );

  return (
    <div
      className="mb-4 flex flex-wrap items-center gap-2"
      role="group"
      aria-label="Saved players"
    >
      {players.map(player => (
        <Button
          key={player.id}
          variant="outline"
          size="sm"
          className={cn(
            "max-w-full max-sm:h-11",
            player.id === currentId && "border-primary! bg-primary/15!"
          )}
          aria-pressed={player.id === currentId}
          onClick={() => onOpen(player.name)}
        >
          <span className="truncate">{player.name}</span>
          <span className="font-normal text-muted-foreground">
            {player.updatedAt === null
              ? "not finished"
              : player.games.toLocaleString("en")}
          </span>
        </Button>
      ))}

      <Dialog onOpenChange={() => setConfirming(null)}>
        <DialogTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground max-sm:h-11"
          >
            <Settings2 />
            Manage
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Saved players</DialogTitle>
            <DialogDescription>
              Their games are kept in this browser, so they open at once. They
              use up to {formatMegabytes(totalBytes)}.
            </DialogDescription>
          </DialogHeader>
          <ul className="divide-y divide-border">
            {players.map(player => (
              <li
                key={player.id}
                className="flex items-center justify-between gap-3 py-2"
              >
                <div className="min-w-0 text-sm">
                  <p className="truncate font-medium">{player.name}</p>
                  <p className="text-muted-foreground">
                    {player.games.toLocaleString("en")} games ·{" "}
                    {player.saved
                      ? formatMegabytes(player.bytes)
                      : "until you close the page"}
                    <br />
                    {player.updatedAt === null
                      ? "Download not finished"
                      : `Updated ${formatTimeAgo(player.updatedAt)}`}
                  </p>
                </div>
                {deleteButton(player.id, "Delete", player.id)}
              </li>
            ))}
          </ul>
          {players.length > 1 && (
            <div className="flex justify-end">
              {deleteButton(ALL, "Delete all")}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
