"""Thin wrapper around the Claude API calls this tool makes."""

from __future__ import annotations

import os
from typing import TypeVar

import anthropic
from pydantic import BaseModel

T = TypeVar("T", bound=BaseModel)

# Claude Opus 5.5 by default. Set LISTENING_MODEL (or LISTENING_LABEL_MODEL for the
# high-volume labelling step only) to trade quality for cost, e.g. claude-haiku-5-5.
MODEL = os.environ.get("LISTENING_MODEL", "claude-opus-5-5")
LABEL_MODEL = os.environ.get("LISTENING_LABEL_MODEL", MODEL)

MAX_TOKENS = 16000
MAX_RESUMES = 5

# If the model declines a request, the API retries it on a fallback model in the same call.
# Claude Haiku has no server-side fallback, so the option is left off for Haiku models.
FALLBACK_BETA = "server-side-fallback-2026-07-01"


class LLMError(RuntimeError):
    """A Claude API call did not produce a usable answer."""


def _fallback_args(model: str) -> dict:
    if "haiku" in model:
        return {}
    return {"betas": [FALLBACK_BETA], "fallbacks": "default"}


def _check(response, what: str) -> None:
    if response.stop_reason == "refusal":
        category = getattr(response.stop_details, "category", None)
        raise LLMError(f"{what}: the model declined the request (category: {category})")
    if response.stop_reason == "max_tokens":
        raise LLMError(f"{what}: the answer was cut off at max_tokens")


def _describe(err: Exception) -> str:
    if isinstance(err, anthropic.AuthenticationError):
        return "the API key was rejected; check ANTHROPIC_API_KEY"
    if isinstance(err, anthropic.PermissionDeniedError):
        return "the API key lacks permission for this request"
    if isinstance(err, anthropic.NotFoundError):
        return "model or endpoint not found; check LISTENING_MODEL"
    if isinstance(err, anthropic.RateLimitError):
        return "still rate limited after the SDK's retries"
    if isinstance(err, anthropic.BadRequestError):
        return f"bad request: {err.message}"
    if isinstance(err, anthropic.APIStatusError):
        return f"API error {err.status_code}: {err.message}"
    if isinstance(err, anthropic.APIConnectionError):
        return "could not reach the API"
    return str(err)


class Claude:
    def __init__(self, client: anthropic.Anthropic | None = None):
        self.client = client or anthropic.Anthropic()

    def search(self, *, system: str, prompt: str, tool: dict, effort: str = "medium"):
        """Run a web search turn. Returns (final text, [(url, title, page_age), ...])."""
        messages: list[dict] = [{"role": "user", "content": prompt}]
        results: list[tuple[str, str, str | None]] = []
        text: list[str] = []
        try:
            for _ in range(MAX_RESUMES + 1):
                response = self.client.beta.messages.create(
                    model=MODEL,
                    max_tokens=MAX_TOKENS,
                    system=system,
                    messages=messages,
                    tools=[tool],
                    output_config={"effort": effort},
                    **_fallback_args(MODEL),
                )
                for block in response.content:
                    if block.type == "text":
                        text.append(block.text)
                    elif block.type == "web_search_tool_result" and isinstance(block.content, list):
                        # On a search error, content is a single error object, not a list.
                        results += [(r.url, r.title, r.page_age) for r in block.content]
                if response.stop_reason != "pause_turn":
                    break
                # The server paused a long turn: send it back unchanged to resume.
                messages.append({"role": "assistant", "content": response.content})
            else:
                raise LLMError(f"web search: still paused after {MAX_RESUMES} resumes")
        except anthropic.APIError as err:
            raise LLMError(f"web search: {_describe(err)}") from err
        _check(response, "web search")
        return "".join(text), results

    def parse(self, *, system: str, prompt: str, schema: type[T], model: str = MODEL,
              effort: str = "medium", what: str = "request") -> T:
        """One request whose answer is validated against a pydantic schema."""
        try:
            response = self.client.beta.messages.parse(
                model=model,
                max_tokens=MAX_TOKENS,
                system=system,
                messages=[{"role": "user", "content": prompt}],
                output_format=schema,
                output_config={"effort": effort},
                **_fallback_args(model),
            )
        except anthropic.APIError as err:
            raise LLMError(f"{what}: {_describe(err)}") from err
        _check(response, what)
        if response.parsed_output is None:
            raise LLMError(f"{what}: the answer did not match the expected format")
        return response.parsed_output
