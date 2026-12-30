import { MonitorDown, Share, SquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { showInstallPrompt, useInstallMode } from "@/lib/install";

/** Shown only where the app can be installed and is not yet */
export default function InstallButton() {
  const mode = useInstallMode();
  if (!mode) return null;

  const button = (
    <Button
      variant="outline"
      size="sm"
      className="max-sm:h-11"
      onClick={mode === "prompt" ? showInstallPrompt : undefined}
    >
      <MonitorDown />
      Install
    </Button>
  );
  if (mode === "prompt") return button;

  // Apple does not let pages open the installation, only explain it
  return (
    <Dialog>
      <DialogTrigger asChild>{button}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Install the app</DialogTitle>
          <DialogDescription>
            Add it to your home screen to open it like any other app.
          </DialogDescription>
        </DialogHeader>
        <ol className="space-y-3 text-sm">
          <li className="flex items-center gap-3">
            <Share className="size-5 shrink-0 text-primary" />
            <span>
              1. Press <strong>Share</strong> in the browser
            </span>
          </li>
          <li className="flex items-center gap-3">
            <SquarePlus className="size-5 shrink-0 text-primary" />
            <span>
              2. Choose <strong>Add to Home Screen</strong>
            </span>
          </li>
        </ol>
      </DialogContent>
    </Dialog>
  );
}
