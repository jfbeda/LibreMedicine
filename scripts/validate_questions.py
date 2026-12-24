#!/usr/bin/env python3
r"""Validate LibreMedicine question files.

Checks every questions/*.md (except files starting with "_", and
LICENSE.md / README.md) against
schema/question.schema.json plus extra rules the schema cannot express:

  - the filename (without .md) equals the id
  - ids are unique across the bank
  - answer is one of the option letters
  - original_work is true
  - an empty references list requires the needs-reference tag
  - each reference has a title or a url (publisher, year, quote and points are optional)
  - a reference's points (such as NICE recommendation 1.3.4) have different labels
  - an image has its credit: source, author, licence (CC-BY-SA-4.0 for own work),
    a source_url for someone else's image, and the patient-privacy confirmation
  - an image's repository copy (image.file, written by export-questions) exists
  - explanation is not empty, unless every wrong option has a reason in
    option_explanations (task 36.8)
  - a reviewed question has a last_reviewed date
  - options are in alphabetical order
  - explanation placeholders (\correct, \answerA to \answerE) are valid and
    point to options that exist
  - option_explanations (optional, one reason per option) only use letters that
    are options, and their placeholders are valid too
  - citations (\cite{1}, \cite{1, 3}, \cite[p. 3]{1}, and \cite{?} for "citation needed") in explanation and option_explanations are
    well-formed and point to references that exist

Usage:
  python scripts/validate_questions.py [QUESTIONS_DIR]

Exits 0 when everything is valid, 1 when any file has errors.
"""
from __future__ import annotations

import datetime as dt
import re
import json
import sys
from pathlib import Path

import yaml
from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_QUESTIONS_DIR = ROOT / "questions"
SCHEMA_PATH = ROOT / "schema" / "question.schema.json"
# Markdown files in questions/ that are documentation, not questions.
NON_QUESTION_FILES = {"LICENSE.md", "README.md"}


# Explanation placeholders (task 18.2); same rules as web/lib/questions/placeholders.ts.
LOOKS_LIKE_PLACEHOLDER = re.compile(r"\\(?:correct|answer)[A-Za-z0-9]*", re.IGNORECASE)
VALID_PLACEHOLDER = re.compile(r"\\(?:correct|answer[A-E])")


def placeholder_errors(explanation: str, letters: set[str], field: str = "explanation") -> list[str]:
    """Errors for placeholders that are misspelt or point to a missing option."""
    errors: list[str] = []
    for token in dict.fromkeys(LOOKS_LIKE_PLACEHOLDER.findall(explanation)):
        if not VALID_PLACEHOLDER.fullmatch(token):
            errors.append(f"{field} has '{token}', which is not a placeholder (use \\correct or \\answerA to \\answerE)")
        elif token != "\\correct" and token[-1] not in letters:
            errors.append(f"{field} refers to {token}, but there is no option {token[-1]}")
    return errors


# Citations (task 26.6); same rules as web/lib/questions/citations.ts.
# An optional note in square brackets, such as a page, as in LaTeX: \cite[p. 3]{1} (task 37.2).
CITE = re.compile(r"\\cite(?:\[([^\]\n]*)\])?\{\s*(\d+(?:\s*,\s*\d+)*)\s*\}")
LOOKS_LIKE_CITE = re.compile(r"\\cite(?![A-Za-z])(?:\[[^\]\n]*\]?)?(?:\{[^}\n]*\}?)?")
# \cite{?} reads "[citation needed]": a claim that still needs a source (task 41.4).
CITATION_NEEDED = re.compile(r"\\cite\{\s*\?\s*\}")


def every_wrong_option_explained(options, answer, reasons) -> bool:
    """True when every option except the answer has a non-empty reason (task 36.8)."""
    if not isinstance(options, dict) or not isinstance(reasons, dict) or answer not in options:
        return False
    wrong = [letter for letter in options if letter != answer]
    return bool(wrong) and all(isinstance(reasons.get(l), str) and reasons[l].strip() for l in wrong)


def citation_errors(text: str, reference_count: int, field: str = "explanation") -> list[str]:
    """Errors for citations that are misspelt or point to a reference that doesn't exist."""
    errors: list[str] = []
    for token in dict.fromkeys(m.group(0) for m in LOOKS_LIKE_CITE.finditer(text)):
        if CITATION_NEEDED.fullmatch(token):
            continue
        match = CITE.fullmatch(token)
        if not match:
            errors.append(
                f"{field} has '{token}', which is not a citation "
                "(use \\cite{1}, \\cite{1, 3}, \\cite[p. 3]{1} or \\cite{?} for citation needed)"
            )
            continue
        for n in (int(x) for x in match.group(2).split(",")):
            if n < 1 or n > reference_count:
                errors.append(f"{field} cites reference {n}, but there are {reference_count} reference(s)")
    return errors


class FrontMatterError(ValueError):
    """Raised when a file has no readable YAML front matter."""


def load_schema() -> dict:
    with open(SCHEMA_PATH, encoding="utf-8") as f:
        return json.load(f)


def parse_front_matter(text: str) -> dict:
    """Return the YAML front matter of a Markdown file as a dict."""
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        raise FrontMatterError("file must start with a '---' line (YAML front matter)")
    for i, line in enumerate(lines[1:], start=1):
        if line.strip() == "---":
            block = "\n".join(lines[1:i])
            break
    else:
        raise FrontMatterError("no closing '---' line for the front matter")
    try:
        data = yaml.safe_load(block)
    except yaml.YAMLError as exc:
        raise FrontMatterError(f"invalid YAML: {exc}") from exc
    except ValueError as exc:
        # PyYAML raises a plain ValueError for impossible dates such as 2026-02-30.
        raise FrontMatterError(f"invalid value in front matter (check dates): {exc}") from exc
    if not isinstance(data, dict):
        raise FrontMatterError("front matter must be a YAML mapping of fields")
    return data


def normalise(data: dict) -> dict:
    """Convert YAML dates to ISO strings so the JSON Schema can check them."""
    out = dict(data)
    value = out.get("last_reviewed")
    if isinstance(value, dt.datetime):
        out["last_reviewed"] = value.date().isoformat()
    elif isinstance(value, dt.date):
        out["last_reviewed"] = value.isoformat()
    return out


def _schema_path(error) -> str:
    return ".".join(str(p) for p in error.absolute_path) or "(top level)"


_NUMBER = re.compile(r"(\d+(?:\.\d+)?)")


def natural_key(text: str) -> tuple:
    """Sort key for option text: lower case, numbers compared as numbers, numbers before text.

    Matches compareNatural() in web/lib/questions/order.ts, so the validator and the
    website agree on what "alphabetical order" means.
    """
    parts = [p for p in _NUMBER.split(text.strip().lower()) if p != ""]
    return tuple((0, float(p), "") if _NUMBER.fullmatch(p) else (1, 0.0, p) for p in parts)


def check_question(path: Path, data: dict, validator: Draft202012Validator) -> list[str]:
    """Return a list of error messages for one parsed question."""
    errors: list[str] = []
    data = normalise(data)

    for err in sorted(validator.iter_errors(data), key=lambda e: list(e.absolute_path)):
        errors.append(f"schema: {_schema_path(err)}: {err.message}")

    qid = data.get("id")
    if qid != path.stem:
        errors.append(f"id '{qid}' does not match filename '{path.stem}'")

    options = data.get("options")
    answer = data.get("answer")
    if isinstance(options, dict) and answer not in options:
        errors.append(f"answer '{answer}' is not one of the option letters {sorted(options)}")
    if isinstance(options, dict) and all(isinstance(v, str) for v in options.values()):
        texts = [options[k] for k in sorted(options)]
        if any(natural_key(a) > natural_key(b) for a, b in zip(texts, texts[1:])):
            errors.append("options must be in alphabetical order (A first); re-letter them and update the answer")

    if data.get("original_work") is not True:
        errors.append("original_work must be true (contributor confirms own work, CC BY-SA 4.0)")

    refs = data.get("references")
    tags = data.get("tags") if isinstance(data.get("tags"), list) else []
    if refs == [] or refs is None:
        if "needs-reference" not in tags:
            errors.append("references is empty, so tags must include 'needs-reference'")
    elif isinstance(refs, list):
        # Title and publisher are optional, but each reference needs a title or a url.
        for i, ref in enumerate(refs):
            if isinstance(ref, dict) and not ref.get("title") and not ref.get("url"):
                errors.append(f"references[{i}] needs a title or a url")
            # Points (task 47.1): \cite[1.3.4]{n} links to the one labelled 1.3.4, so labels differ.
            points = ref.get("points") if isinstance(ref, dict) else None
            if isinstance(points, list):
                seen = set()
                for point in points:
                    label = point.get("label") if isinstance(point, dict) else None
                    if not isinstance(label, str):
                        continue
                    key = " ".join(label.split()).lower()
                    if key in seen:
                        errors.append(f"references[{i}] has the point '{label.strip()}' more than once")
                    seen.add(key)

    image = data.get("image")
    if isinstance(image, dict):
        # Image credits (task 21.3), in plain words; the schema checks the same rules.
        if image.get("privacy_confirmed") is not True:
            errors.append("image.privacy_confirmed must be true (no identifiable patient, or written consent)")
        if image.get("source") == "own-work" and image.get("licence") != "CC-BY-SA-4.0":
            errors.append("an own-work image must be licensed CC-BY-SA-4.0, like the question")
        if image.get("source") == "external" and not image.get("source_url"):
            errors.append("an external image needs source_url, the page it came from")
        for field in ("source", "author", "licence"):
            if not image.get(field):
                errors.append(f"image needs {field} (who made it and under what licence)")
        # The repository's copy of the image (task 39.12), written by export-questions.
        copy = image.get("file")
        if isinstance(copy, str) and copy.startswith("images/") and not (path.parent / copy).is_file():
            errors.append(f"image.file is {copy}, but there is no such file in questions/images/")

    explanation = data.get("explanation")
    reasons = data.get("option_explanations")
    if not isinstance(explanation, str) or not explanation.strip():
        if not every_wrong_option_explained(options, data.get("answer"), reasons):
            errors.append("explanation must not be empty, unless every wrong option has a reason in option_explanations")
    elif isinstance(options, dict):
        errors.extend(placeholder_errors(explanation, set(options)))
    reference_count = len(refs) if isinstance(refs, list) else 0
    if isinstance(explanation, str):
        errors.extend(citation_errors(explanation, reference_count))

    # One reason per option (task 26.5), under the option it explains.
    if isinstance(reasons, dict) and isinstance(options, dict):
        for letter in sorted(reasons):
            if letter not in options:
                errors.append(f"option_explanations has {letter}, but there is no option {letter}")
            elif isinstance(reasons[letter], str):
                field = f"option_explanations.{letter}"
                errors.extend(placeholder_errors(reasons[letter], set(options), field))
                errors.extend(citation_errors(reasons[letter], reference_count, field))

    if data.get("status") == "reviewed" and not data.get("last_reviewed"):
        errors.append("status is 'reviewed' but last_reviewed has no date")

    return errors


def validate_dir(questions_dir: Path) -> dict[str, list[str]]:
    """Validate every question in a directory. Returns {filename: [errors]}."""
    validator = Draft202012Validator(load_schema(), format_checker=FormatChecker())
    results: dict[str, list[str]] = {}
    seen_ids: dict[str, str] = {}

    for path in sorted(questions_dir.glob("*.md")):
        if path.name.startswith("_") or path.name in NON_QUESTION_FILES:
            continue
        try:
            data = parse_front_matter(path.read_text(encoding="utf-8"))
        except (FrontMatterError, UnicodeDecodeError) as exc:
            results[path.name] = [str(exc)]
            continue

        errors = check_question(path, data, validator)
        qid = data.get("id")
        if isinstance(qid, str):
            if qid in seen_ids:
                errors.append(f"duplicate id '{qid}' (also used in {seen_ids[qid]})")
            else:
                seen_ids[qid] = path.name
        results[path.name] = errors

    return results


def main(argv: list[str]) -> int:
    questions_dir = Path(argv[1]) if len(argv) > 1 else DEFAULT_QUESTIONS_DIR
    if not questions_dir.is_dir():
        print(f"error: {questions_dir} is not a directory", file=sys.stderr)
        return 2

    results = validate_dir(questions_dir)
    failed = {name: errs for name, errs in results.items() if errs}

    for name, errs in failed.items():
        print(f"FAIL {name}")
        for e in errs:
            print(f"  - {e}")

    total = len(results)
    if failed:
        print(f"\n{len(failed)} of {total} question file(s) have errors.")
        return 1
    print(f"OK: {total} question file(s) valid.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
