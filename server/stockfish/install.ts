import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { access, chmod, mkdir, readdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";

/** Everything Stockfish-related is stored here, inside the project */
export const DATA_DIR = path.resolve(
  process.env.STOCKFISH_DIR || path.join(".local", "stockfish")
);
const ENGINE_DIR = path.join(DATA_DIR, "engine");

// Official builds. To update, copy the file names, sizes and SHA-256 digests
// from https://github.com/official-stockfish/Stockfish/releases
const RELEASE_URL =
  "https://github.com/official-stockfish/Stockfish/releases/download/sf_19";
const BUILDS: Record<string, { file: string; size: number; sha256: string }> = {
  "linux-x64": {
    file: "stockfish-linux-x86-64-universal.tar.gz",
    size: 81_400_000,
    sha256: "9defc0d4e55d49c65a6d042f3e571a39fcea499ade6dbe741b53b8c65e03611f",
  },
  "linux-arm64": {
    file: "stockfish-linux-arm64-universal.tar.gz",
    size: 80_200_000,
    sha256: "fe26cfd1d9db4c8af3d21e24d9ff34cacb31c1f940085a7583da11796f2bac01",
  },
  "darwin-x64": {
    file: "stockfish-macos-universal.tar.gz",
    size: 82_300_000,
    sha256: "a1f0e3bcc5a6927a11fe6fc8e54a779754645f3c2bae2cf13420fd1957adaa77",
  },
  "darwin-arm64": {
    file: "stockfish-macos-universal.tar.gz",
    size: 82_300_000,
    sha256: "a1f0e3bcc5a6927a11fe6fc8e54a779754645f3c2bae2cf13420fd1957adaa77",
  },
  "win32-x64": {
    file: "stockfish-windows-x86-64-universal.zip",
    size: 81_400_000,
    sha256: "3c8bf1f9ea66a09350a40df4f632288285ac206d99f33ab5842c408fc30b48a7",
  },
  "win32-arm64": {
    file: "stockfish-windows-arm64-universal.zip",
    size: 80_200_000,
    sha256: "8372ad3f0d7276deb2c70f801f541ec7db463219fc6d9c7592864e542aa4f401",
  },
};

export const build = BUILDS[`${process.platform}-${process.arch}`];

const exists = (file: string) =>
  access(file).then(
    () => true,
    () => false
  );

async function findExecutable(dir: string): Promise<string | null> {
  if (!(await exists(dir))) return null;
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  const pattern =
    process.platform === "win32" ? /^stockfish.*\.exe$/i : /^stockfish[^.]*$/i;
  const entry = entries.find(e => e.isFile() && pattern.test(e.name));
  return entry ? path.join(entry.parentPath, entry.name) : null;
}

/** Places to look for Stockfish, in order of preference */
export async function findCandidates(): Promise<string[]> {
  if (process.env.STOCKFISH_PATH) return [process.env.STOCKFISH_PATH];
  const installed = await findExecutable(ENGINE_DIR);
  const candidates = installed ? [installed] : [];
  candidates.push("stockfish");
  // Debian and Ubuntu install it here, which is not always in PATH
  if (process.platform === "linux") candidates.push("/usr/games/stockfish");
  return candidates;
}

/** Download, verify and unpack the official build for this computer */
export async function installEngine(
  onProgress: (downloadedBytes: number) => void
): Promise<void> {
  if (!build) throw new Error("There is no Stockfish build for this computer");

  const tempDir = path.join(DATA_DIR, "download");
  await rm(tempDir, { recursive: true, force: true });
  const unpackDir = path.join(tempDir, "engine");
  await mkdir(unpackDir, { recursive: true });

  try {
    const response = await fetch(`${RELEASE_URL}/${build.file}`);
    if (!response.ok || !response.body) {
      throw new Error(`Download failed (HTTP ${response.status})`);
    }
    const archive = path.join(tempDir, build.file);
    const hash = createHash("sha256");
    let downloaded = 0;
    await pipeline(
      Readable.fromWeb(response.body as never),
      new Transform({
        transform(chunk: Buffer, _encoding, callback) {
          hash.update(chunk);
          downloaded += chunk.length;
          onProgress(downloaded);
          callback(null, chunk);
        },
      }),
      createWriteStream(archive)
    );
    if (hash.digest("hex") !== build.sha256) {
      throw new Error("The downloaded file is corrupt (wrong checksum)");
    }

    // Windows 10+ includes a tar that also unpacks zip files
    const tar =
      process.platform === "win32"
        ? path.join(
            process.env.SystemRoot ?? "C:\\Windows",
            "System32\\tar.exe"
          )
        : "tar";
    await promisify(execFile)(tar, ["-xf", archive, "-C", unpackDir]);

    const executable = await findExecutable(unpackDir);
    if (!executable) throw new Error("Stockfish was not found in the download");
    await chmod(executable, 0o755);
    await rm(ENGINE_DIR, { recursive: true, force: true });
    await rename(unpackDir, ENGINE_DIR);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}
