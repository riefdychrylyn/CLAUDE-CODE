# EWG social listening

Collects public web mentions of EagleWings Group brands, labels each one for sentiment and
theme, and writes a weekly digest per brand with campaign ideas. This is phase 1 of the
[first version plan](https://claude.ai/artifact/KaC12GmyP6pEy5xkWv56qA): open web only.
Google reviews, Instagram and Facebook come in later phases.

## How it works

1. **Collect** (`listening/collect.py`). For each brand in `brands.yaml`, Claude searches the
   web for recent mentions and writes research notes. A second call turns the notes into
   records. A record is kept only if its URL is one the search really returned, so an invented
   page cannot get in.
2. **Label** (`listening/label.py`). Each new mention gets a sentiment (positive, negative,
   mixed, neutral), themes from the brand's list, an intent (praise, complaint, question, wish,
   purchase interest) and an urgent flag.
3. **Digest** (`listening/digest.py`). Counts are computed in code. Claude writes the headline,
   what people praised, criticised and want, and up to three campaign ideas, each citing the
   mentions behind it. Quotes in the digest are printed from the database, not from the model.

Mentions live in `data/mentions.db` (SQLite). Digests are written to
`digests/<week start>/<brand>.md`.

## Running it

```bash
cd social-listening
pip install -r requirements.txt
ant auth login                # or set ANTHROPIC_API_KEY

python -m listening run --lookback-days 60   # first run: backfill two months
python -m listening run                      # daily: last 7 days, skips what is stored
python -m listening digest                   # last full Monday to Sunday week
python -m listening digest --week 2026-12-09 --brand loft
python -m listening stats                    # what is stored, no API calls
```

`collect` and `label` also exist as separate commands. Every command takes `--brand <id>`.

## Schedule

`.github/workflows/social-listening.yml` runs `run` every day at 06:00 Singapore time, writes
digests on Mondays, and commits the database and digests back to the repository. It needs one
repository secret, `ANTHROPIC_API_KEY`. It can also be started by hand from the Actions tab,
with a longer lookback for the first run.

## Changing what is tracked

Edit `brands.yaml`. Each brand has search phrases, things to exclude, and a type that picks its
theme list. Konoha is present but `enabled: false` until its description is confirmed, because
the name alone matches unrelated results.

## Models and cost

Every call uses Claude Opus 5.5 by default. Set `LISTENING_MODEL` to change the model for all
steps, or `LISTENING_LABEL_MODEL` to change only the labelling step, which is the one that grows
with mention volume. A daily run makes one search call and up to two short calls per brand.

## Tests

```bash
pip install -r requirements-dev.txt
python -m pytest tests
```

The tests use stand-ins for the Claude API and need no credentials.

## Known limits

- Coverage is what web search can see. Instagram, TikTok, Facebook and most Google review text
  are not reachable this way.
- "This week" in a digest means first seen by the tool that week. Pages do not always show a
  publish date, so the first backfill run lands in a single week.
- A page with many reviews is sampled, not read in full.
