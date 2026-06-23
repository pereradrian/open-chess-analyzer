#!/usr/bin/env python3
"""
download_chess_pgns.py

Usage:
    python download_chess_pgns.py MagnusCarlsen
"""

from __future__ import annotations
import argparse
import sys
import time
import shutil
from pathlib import Path
from typing import List
from curl_cffi import requests
from tqdm import tqdm

BASE = "https://api.chess.com/pub/player"

# Cambio prudente entre requests para no golpear la API
REQUEST_TIMEOUT = 15  # segundos

HEADERS = {
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "Pragma": "no-cache",
    "Upgrade-Insecure-Requests": "1",
    "Host": "api.chess.com",
    "Accept-Encoding": "gzip, deflate, br, zstd",
    "Sec-GPC": "1",
    "Connection": "keep-alive",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "none",
    "Sec-Fetch-User": "?1",
    "Priority": "u=0, i"
    
}

def create_session(retries: int = 3, backoff: float = 0.5) -> requests.Session:
    session = requests.Session()
    session.headers.update(HEADERS)
    return session

def get_json(session, url, max_attempts=8):
    last_error = None

    for attempt in range(max_attempts):
        try:
            response = session.get(
                url,
                impersonate="chrome",
                http_version="v3",
                timeout=30,
            )

            response.raise_for_status()
            return response.json()

        except Exception as exception:
            last_error = exception

            wait = min(2 ** attempt, 30)
            print(
                f"Attempt {attempt + 1}/{max_attempts} failed: "
                f"{type(exception).__name__}: {exception}. Retrying in {wait}s..."
            )

            time.sleep(wait)

    raise last_error

def get_archives(session: requests.Session, username: str) -> List[str]:
    url = f"{BASE}/{username}/games/archives"
    print(url)
    body = get_json(session, url)
    archives = body.get("archives", [])
    return archives


def download_archive(session: requests.Session, archive_url: str) -> List[str]:
    """
    Devuelve lista de PGN strings (una por cada partida) contenidas en el archive_url.
    """
    body = get_json(session, archive_url)
    games = body.get("games", [])
    pgns: List[str] = []
    for g in games:
        # Según la API, el campo 'pgn' contiene la partida en formato PGN
        pgn = g.get("pgn")
        if pgn:
            pgns.append(pgn)
    return pgns


def safe_write_text(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def main(argv=None):
    parser = argparse.ArgumentParser(description="Download all chess.com games for a user into PGN(s) and zip them.")
    parser.add_argument("username", help="Chess.com username (e.g. perrini95)")
    parser.add_argument("--out", "-o", default="output", help="Output base folder (default: ./output)")
    parser.add_argument("--sleep", type=float, default=0.3, help="Sleep seconds between archive requests (default: 0.3)")
    parser.add_argument("--no-zip", action="store_true", help="Do not compress into a zip (keep folder)")
    args = parser.parse_args(argv)

    username = args.username
    out_base = Path(args.out).resolve()
    user_dir = out_base / username
    user_dir.mkdir(parents=True, exist_ok=True)

    session = create_session()

    archives = get_archives(session, username)


    if not archives:
        print(f"No archives found for user '{username}'.")
        sys.exit(0)

    print(f"Found {len(archives)} archives for user '{username}'. Downloading...")

    # Barra principal sobre archives
    total_games_downloaded = 0
    archive_files: List[Path] = []

    for archive_url in tqdm(archives, desc="Archives", unit="archive"):
        # Nombre de archivo: yyyy-mm.pgn extraído de la URL final
        # normalmente archive_url termina en /YYYY/MM
        try:
            parts = archive_url.rstrip("/").split("/")
            file_tag = "_".join(parts[-2:])  # e.g. 2023_07
            archive_fname = f"{username}_{file_tag}.pgn"
            archive_path = user_dir / archive_fname

            pgns = download_archive(session, archive_url)

            # Si no hay partidas, crear archivo vacío o saltar
            if not pgns:
                # crea un pequeño archivo indicando que no había juegos
                archive_path.write_text(f"; No games found in {archive_url}\n", encoding="utf-8")
                archive_files.append(archive_path)
                time.sleep(args.sleep)
                continue

            # Escribir todas las partidas como concatenación de PGN
            with archive_path.open("w", encoding="utf-8") as fh:
                for pgn in tqdm(pgns, desc=f"  {file_tag}", unit="game", leave=False):
                    fh.write(pgn.strip())
                    fh.write("\n\n")
                    total_games_downloaded += 1

            archive_files.append(archive_path)
            time.sleep(args.sleep)

        except Exception as e:
            print(f"\nError processing {archive_url}: {e}", file=sys.stderr)

    print(f"\nDownloaded {total_games_downloaded} games into folder: {user_dir}")

    # Crear zip
    if not args.no_zip:
        zip_base = out_base / f"{username}_pgns"
        # shutil.make_archive requires str(base_name) and will append .zip
        archive_file = shutil.make_archive(str(zip_base), "zip", root_dir=user_dir)
        print(f"Compressed folder into zip: {archive_file}")
    else:
        print("Skipping compression (--no-zip set).")

    print("Done.")


if __name__ == "__main__":
    main()
