"""Command line entry point: python -m listening <command>."""

from __future__ import annotations

import argparse
import json
import sys
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from .collect import collect_brand
from .config import DEFAULT_CONFIG, DEFAULT_DB, DEFAULT_DIGEST_DIR, load_config
from .digest import last_full_week, write_digest
from .label import label_brand
from .llm import Claude, LLMError
from .store import Store


def _parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="listening", description="EWG social listening")
    p.add_argument("--config", type=Path, default=DEFAULT_CONFIG)
    p.add_argument("--db", type=Path, default=DEFAULT_DB)
    sub = p.add_subparsers(dest="command", required=True)

    def brand_arg(sp):
        sp.add_argument("--brand", help="brand id from brands.yaml (default: all enabled brands)")

    def lookback_arg(sp):
        sp.add_argument("--lookback-days", type=int, default=7,
                        help="how far back to look for mentions (use a larger value for the first run)")

    for name, text in (("collect", "search the web for new mentions"),
                       ("run", "collect, then label")):
        sp = sub.add_parser(name, help=text)
        brand_arg(sp)
        lookback_arg(sp)
    brand_arg(sub.add_parser("label", help="label mentions that have no labels yet"))
    sp = sub.add_parser("digest", help="write the weekly digest for each brand")
    brand_arg(sp)
    sp.add_argument("--week", type=date.fromisoformat,
                    help="any date in the week to report (default: the last full Monday to Sunday)")
    sp.add_argument("--out", type=Path, default=DEFAULT_DIGEST_DIR)
    sub.add_parser("stats", help="show how many mentions are stored")
    return p


def main(argv: list[str] | None = None) -> int:
    args = _parser().parse_args(argv)
    config = load_config(args.config)
    store = Store(args.db)
    now = datetime.now(ZoneInfo(config.market.timezone))
    today = now.date()

    if args.command == "stats":
        for row in store.counts():
            print(json.dumps(dict(row)))
        return 0

    brands = config.select(args.brand)
    try:
        claude = Claude()
    except Exception as err:  # the SDK raises here when it finds no credentials
        print(f"Could not set up the Claude client: {err}", file=sys.stderr)
        return 2
    failed = 0
    for brand in brands:
        # One brand failing should not stop the others; the exit code still reports it.
        try:
            if args.command in ("collect", "run"):
                print(json.dumps(collect_brand(claude, store, config, brand, today=today.isoformat(),
                                               lookback_days=args.lookback_days)))
            if args.command in ("label", "run"):
                print(json.dumps(label_brand(claude, store, config, brand,
                                             now=now.isoformat(timespec="seconds"))))
            if args.command == "digest":
                if args.week:
                    start = args.week - timedelta(days=args.week.weekday())
                else:
                    start, _ = last_full_week(today)
                print(write_digest(claude, store, brand, week_start=start, out_dir=args.out))
        except LLMError as err:
            failed += 1
            print(f"{brand.id}: {err}", file=sys.stderr)
    return 1 if failed else 0
