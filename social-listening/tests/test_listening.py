import json
from datetime import date
from types import SimpleNamespace

import pytest

from listening import cli
from listening.collect import ExtractedMention, Extraction, collect_brand
from listening.config import load_config
from listening.digest import Idea, Narrative, Point, last_full_week, write_digest
from listening.label import Label, LabelBatch, label_brand
from listening.llm import Claude, LLMError
from listening.store import NewMention, Store, mention_id, normalize_url


@pytest.fixture
def config():
    return load_config()


@pytest.fixture
def store():
    s = Store(":memory:")
    yield s
    s.close()


class FakeClaude:
    """Stands in for llm.Claude: returns canned answers and records the calls."""

    def __init__(self, notes="", results=(), answers=()):
        self.notes, self.results, self.answers = notes, list(results), list(answers)
        self.calls = []

    def search(self, **kw):
        self.calls.append(("search", kw))
        return self.notes, self.results

    def parse(self, **kw):
        self.calls.append(("parse", kw))
        answer = self.answers.pop(0)
        return answer(kw) if callable(answer) else answer


def extracted(url, excerpt="Great lobster risotto", kind="review", author="Mei", published="2026-12-08"):
    return ExtractedMention(url=url, title="t", kind=kind, author=author, published=published,
                            excerpt=excerpt, language="en")


def stored(store, brand="loft", url="https://blog.sg/a", excerpt="Nice", seen="2026-12-08", **kw):
    m = NewMention(brand=brand, source="web", kind=kw.get("kind", "review"), url=url, title="t",
                   author=kw.get("author", "Mei"), published=None, excerpt=excerpt, language="en",
                   grounded=True)
    assert store.add(m, first_seen=seen)
    return mention_id(brand, m.kind, url, m.author, excerpt)


# --- config ---------------------------------------------------------------

def test_config_loads_the_five_brands_and_skips_disabled_ones(config):
    assert [b.id for b in config.brands] == ["yacht", "loft", "cinematics", "tth", "konoha"]
    assert "konoha" not in [b.id for b in config.select()]
    assert [b.id for b in config.select("konoha")] == ["konoha"]  # can still be run by name
    with pytest.raises(KeyError):
        config.select("nope")


# --- store ----------------------------------------------------------------

def test_normalize_url_drops_tracking_fragment_and_www():
    assert normalize_url("https://WWW.Blog.sg/a/?utm_source=x&id=3#top") == "https://blog.sg/a?id=3"


def test_article_is_stored_once_per_page_but_reviews_once_per_voice(store):
    stored(store, url="https://news.sg/a", excerpt="first quote", kind="article")
    again = NewMention("loft", "web", "article", "https://www.news.sg/a/?utm_source=x", "t", None, None,
                       "a different quote", "en", True)
    assert store.add(again, "2026-12-09") is False

    stored(store, url="https://reviews.sg/loft", excerpt="Loved it", author="A")
    stored(store, url="https://reviews.sg/loft", excerpt="Slow service", author="B")
    same = NewMention("loft", "web", "review", "https://reviews.sg/loft", "t", "A", None, "Loved  it", "en", True)
    assert store.add(same, "2026-12-09") is False


# --- collect --------------------------------------------------------------

def test_collect_keeps_only_mentions_whose_url_the_search_returned(config, store):
    brand = config.select("loft")[0]
    fake = FakeClaude(
        notes="notes",
        results=[("https://www.blog.sg/loft-review?utm_source=g", "Loft review", None)],
        answers=[Extraction(mentions=[
            extracted("https://blog.sg/loft-review"),
            extracted("https://made-up.example/review"),
            extracted("https://blog.sg/loft-review", excerpt="   "),
            extracted("https://blog.sg/loft-review", excerpt="Second voice", author="Raj", published="last week"),
        ])],
    )
    stats = collect_brand(fake, store, config, brand, today="2026-12-11")
    assert stats == {"brand": "loft", "search_results": 1, "extracted": 3, "ungrounded": 1, "new": 2}
    rows = store.unlabelled("loft")
    assert {r["url"] for r in rows} == {"https://blog.sg/loft-review"}
    assert sorted(r["published"] or "" for r in rows) == ["", "2026-12-08"]  # bad date dropped

    # A second run with the same findings adds nothing and tells the search what is known.
    fake2 = FakeClaude(notes="notes", results=fake.results,
                       answers=[Extraction(mentions=[extracted("https://blog.sg/loft-review")])])
    assert collect_brand(fake2, store, config, brand, today="2026-12-12")["new"] == 0
    assert "https://blog.sg/loft-review" in fake2.calls[0][1]["prompt"]


def test_collect_skips_extraction_when_search_says_nothing(config, store):
    fake = FakeClaude(notes="  ")
    stats = collect_brand(fake, store, config, config.select("tth")[0], today="2026-12-11")
    assert stats["new"] == 0 and [c[0] for c in fake.calls] == ["search"]


def test_search_tool_targets_singapore_and_direct_calls(config, store):
    fake = FakeClaude()
    collect_brand(fake, store, config, config.select("yacht")[0], today="2026-12-11", lookback_days=30)
    tool = fake.calls[0][1]["tool"]
    assert tool["user_location"]["country"] == "SG" and tool["allowed_callers"] == ["direct"]
    assert "last 30 days" in fake.calls[0][1]["prompt"]


# --- label ----------------------------------------------------------------

def test_label_applies_valid_labels_and_leaves_skipped_ones_for_next_run(config, store):
    brand = config.select("loft")[0]
    a = stored(store, excerpt="Food was shiok but waited 40 min", author="A")
    b = stored(store, excerpt="Do they take bookings?", author="B")
    fake = FakeClaude(answers=[LabelBatch(labels=[
        Label(mention_id=a, sentiment="mixed", reason="Liked the food, long wait.",
              themes=["food quality", "waiting time", "not a theme"], intent="complaint", urgent=False),
        Label(mention_id="invented", sentiment="positive", reason="x", themes=[], intent="praise", urgent=False),
    ])])
    stats = label_brand(fake, store, config, brand, now="2026-12-11T06:00:00+08:00")
    assert stats == {"brand": "loft", "to_label": 2, "labelled": 1}
    row = store.in_window("loft", "2026-12-01", "2026-12-31")[0]
    assert row["sentiment"] == "mixed" and json.loads(row["themes"]) == ["food quality", "waiting time"]
    assert [r["id"] for r in store.unlabelled("loft")] == [b]


# --- digest ---------------------------------------------------------------

def test_last_full_week_is_the_previous_monday_to_sunday():
    assert last_full_week(date(2026, 12, 14)) == (date(2026, 12, 7), date(2026, 12, 13))  # a Monday
    assert last_full_week(date(2026, 12, 11)) == (date(2026, 11, 30), date(2026, 12, 6))  # a Friday


def test_digest_reports_counts_and_quotes_stored_text(config, store, tmp_path):
    brand = config.select("loft")[0]
    good = stored(store, excerpt="Best risotto in Bukit Timah", author="Mei", seen="2026-12-08")
    bad = stored(store, excerpt="Found a hair in my soup | never again", author="Raj", seen="2026-12-09",
                 url="https://forum.sg/t/1", kind="forum_post")
    stored(store, excerpt="Old one", author="Old", seen="2026-12-01")
    for mid, sentiment, intent, urgent in ((good, "positive", "praise", False), (bad, "negative", "complaint", True)):
        store.set_label(mid, sentiment=sentiment, reason=f"{sentiment} | reason", themes=["food quality"],
                        intent=intent, urgent=urgent, labelled_at="x")
    store.set_label(store.unlabelled("loft")[0]["id"], sentiment="neutral", reason="r", themes=[],
                    intent="other", urgent=False, labelled_at="x")

    fake = FakeClaude(answers=[Narrative(
        headline="A hygiene complaint needs an answer.",
        praised=[Point(point="The risotto.", mention_ids=[good, "invented"])],
        criticised=[Point(point="Hygiene.", mention_ids=[bad])],
        wants=[],
        campaign_ideas=[Idea(title="Risotto week", what_to_do="Feature it.", why="It is praised.", mention_ids=[good])],
    )])
    path = write_digest(fake, store, brand, week_start=date(2026, 12, 7), out_dir=tmp_path)
    text = path.read_text()
    assert path == tmp_path / "2026-12-07" / "loft.md"
    assert "Week of 7 Dec 2026 to 13 Dec 2026" in text
    assert "New mentions: 2 (+1 vs previous week)" in text
    assert "Negative: 1 (+1 vs previous week)" in text
    assert "| food quality | 2 | 1 | 0 | 0 | 1 |" in text
    assert "## Needs a reply" in text and "Found a hair in my soup" in text
    assert '"Best risotto in Bukit Timah" (Mei, [blog.sg](https://blog.sg/a))' in text
    assert "## What people want" not in text  # empty sections are left out
    assert "1. **Risotto week.**" in text
    assert "negative / reason" in text  # pipes cannot break the mentions table
    prompt = fake.calls[0][1]["prompt"]
    assert "Old one" not in prompt and "Best risotto" in prompt


def test_digest_for_a_quiet_week_makes_no_model_call(config, store, tmp_path):
    fake = FakeClaude()
    path = write_digest(fake, store, config.select("tth")[0], week_start=date(2026, 12, 7), out_dir=tmp_path)
    assert "No new public mentions" in path.read_text() and fake.calls == []


# --- llm wrapper ----------------------------------------------------------

def _response(stop_reason, *blocks):
    return SimpleNamespace(stop_reason=stop_reason, content=list(blocks), stop_details=None)


class FakeSDK:
    def __init__(self, responses):
        self.responses, self.requests = list(responses), []
        self.beta = SimpleNamespace(messages=SimpleNamespace(create=self._create))

    def _create(self, **kw):
        self.requests.append({**kw, "messages": list(kw["messages"])})
        return self.responses.pop(0)


def test_search_resumes_paused_turns_and_ignores_search_errors():
    hit = SimpleNamespace(url="https://blog.sg/a", title="A", page_age="2 days ago")
    paused = _response("pause_turn",
                       SimpleNamespace(type="web_search_tool_result", content=[hit]),
                       SimpleNamespace(type="web_search_tool_result",
                                       content=SimpleNamespace(type="web_search_tool_result_error",
                                                               error_code="max_uses_exceeded")))
    done = _response("end_turn", SimpleNamespace(type="text", text="notes"))
    sdk = FakeSDK([paused, done])
    text, results = Claude(sdk).search(system="s", prompt="p", tool={"type": "x", "name": "web_search"})
    assert text == "notes" and results == [("https://blog.sg/a", "A", "2 days ago")]
    assert [m["role"] for m in sdk.requests[1]["messages"]] == ["user", "assistant"]
    assert sdk.requests[1]["messages"][1]["content"] is paused.content
    assert sdk.requests[0]["fallbacks"] == "default"


def test_search_raises_on_refusal():
    sdk = FakeSDK([SimpleNamespace(stop_reason="refusal", content=[], stop_details=SimpleNamespace(category="x"))])
    with pytest.raises(LLMError, match="declined"):
        Claude(sdk).search(system="s", prompt="p", tool={})


# --- cli ------------------------------------------------------------------

def test_cli_stats_needs_no_credentials(tmp_path, capsys):
    db = tmp_path / "m.db"
    s = Store(db)
    stored(s)
    s.close()
    assert cli.main(["--db", str(db), "stats"]) == 0
    assert json.loads(capsys.readouterr().out) == {"brand": "loft", "total": 1, "labelled": 0, "latest": "2026-12-08"}


def test_cli_reports_a_failed_brand_and_carries_on(tmp_path, monkeypatch, capsys):
    class Flaky(FakeClaude):
        def search(self, **kw):
            if "Loft" in kw["prompt"]:
                raise LLMError("web search: could not reach the API")
            return "", []

    monkeypatch.setattr(cli, "Claude", Flaky)
    assert cli.main(["--db", str(tmp_path / "m.db"), "collect"]) == 1
    out = capsys.readouterr()
    assert "loft: web search: could not reach the API" in out.err
    assert out.out.count('"brand"') == 3  # the other enabled brands still ran
