"""SQLite storage for mentions."""

from __future__ import annotations

import hashlib
import json
import re
import sqlite3
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

SCHEMA = """
CREATE TABLE IF NOT EXISTS mentions (
    id               TEXT PRIMARY KEY,
    brand            TEXT NOT NULL,
    source           TEXT NOT NULL,   -- collector that found it, e.g. 'web'
    kind             TEXT NOT NULL,   -- article, review, forum_post, social_post, listing
    url              TEXT NOT NULL,
    site             TEXT NOT NULL,
    title            TEXT,
    author           TEXT,
    published        TEXT,            -- ISO date as stated on the page, may be NULL
    excerpt          TEXT NOT NULL,
    language         TEXT,
    grounded         INTEGER NOT NULL, -- 1 if the URL was in the search results the API returned
    first_seen       TEXT NOT NULL,   -- ISO date (market timezone) the tool first saw it
    sentiment        TEXT,
    sentiment_reason TEXT,
    themes           TEXT,            -- JSON list
    intent           TEXT,
    urgent           INTEGER,
    labelled_at      TEXT
);
CREATE INDEX IF NOT EXISTS mentions_brand_seen ON mentions (brand, first_seen);
"""

# One mention per page for these kinds; pages of the other kinds can hold many voices.
SINGLE_VOICE_KINDS = {"article", "listing"}

_TRACKING = re.compile(r"^(utm_|fbclid$|gclid$|igshid$|ref$|ref_src$)")


def normalize_url(url: str) -> str:
    """Lower-case the host and drop fragments, tracking parameters and trailing slashes."""
    parts = urlsplit(url.strip())
    host = parts.netloc.lower().removeprefix("www.")
    query = "&".join(
        kv for kv in parts.query.split("&") if kv and not _TRACKING.match(kv.split("=")[0])
    )
    return urlunsplit((parts.scheme.lower() or "https", host, parts.path.rstrip("/"), query, ""))


def site_of(url: str) -> str:
    return urlsplit(url).netloc.lower().removeprefix("www.")


def mention_id(brand: str, kind: str, url: str, author: str | None, excerpt: str) -> str:
    key = [brand, normalize_url(url)]
    if kind not in SINGLE_VOICE_KINDS:
        key += [(author or "").strip().lower(), " ".join(excerpt.lower().split())[:200]]
    return hashlib.sha256("\x1f".join(key).encode()).hexdigest()[:16]


@dataclass
class NewMention:
    brand: str
    source: str
    kind: str
    url: str
    title: str | None
    author: str | None
    published: str | None
    excerpt: str
    language: str | None
    grounded: bool


class Store:
    def __init__(self, path: Path | str):
        if str(path) != ":memory:":
            Path(path).parent.mkdir(parents=True, exist_ok=True)
        self.db = sqlite3.connect(str(path))
        self.db.row_factory = sqlite3.Row
        self.db.executescript(SCHEMA)

    def close(self) -> None:
        self.db.close()

    def add(self, m: NewMention, first_seen: str) -> bool:
        """Insert a mention. Returns False if it was already stored."""
        cur = self.db.execute(
            "INSERT OR IGNORE INTO mentions (id, brand, source, kind, url, site, title, author,"
            " published, excerpt, language, grounded, first_seen)"
            " VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                mention_id(m.brand, m.kind, m.url, m.author, m.excerpt),
                m.brand, m.source, m.kind, normalize_url(m.url), site_of(m.url), m.title,
                m.author, m.published, m.excerpt, m.language, int(m.grounded), first_seen,
            ),
        )
        self.db.commit()
        return cur.rowcount == 1

    def unlabelled(self, brand: str) -> list[sqlite3.Row]:
        return self.db.execute(
            "SELECT * FROM mentions WHERE brand = ? AND labelled_at IS NULL ORDER BY first_seen, id",
            (brand,),
        ).fetchall()

    def set_label(self, mention_id_: str, *, sentiment: str, reason: str, themes: list[str],
                  intent: str, urgent: bool, labelled_at: str) -> None:
        self.db.execute(
            "UPDATE mentions SET sentiment=?, sentiment_reason=?, themes=?, intent=?, urgent=?,"
            " labelled_at=? WHERE id=?",
            (sentiment, reason, json.dumps(themes), intent, int(urgent), labelled_at, mention_id_),
        )
        self.db.commit()

    def in_window(self, brand: str, start: str, end: str) -> list[sqlite3.Row]:
        """Labelled mentions first seen on start..end inclusive (ISO dates)."""
        return self.db.execute(
            "SELECT * FROM mentions WHERE brand = ? AND first_seen BETWEEN ? AND ?"
            " AND labelled_at IS NOT NULL ORDER BY first_seen, id",
            (brand, start, end),
        ).fetchall()

    def known_urls(self, brand: str, limit: int = 60) -> list[str]:
        rows = self.db.execute(
            "SELECT DISTINCT url FROM mentions WHERE brand = ? ORDER BY first_seen DESC LIMIT ?",
            (brand, limit),
        ).fetchall()
        return [r["url"] for r in rows]

    def counts(self) -> list[sqlite3.Row]:
        return self.db.execute(
            "SELECT brand, COUNT(*) AS total, SUM(labelled_at IS NOT NULL) AS labelled,"
            " MAX(first_seen) AS latest FROM mentions GROUP BY brand ORDER BY brand"
        ).fetchall()
