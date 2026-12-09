"""Pure, non-normative witness for synthetic symbol IDs and read-only split preview."""

import json
from dataclasses import dataclass
from hashlib import sha256
from typing import Any

KINDS = {"class", "slot", "enum-meaning"}


@dataclass(frozen=True, slots=True)
class Symbol:
    id: str
    kind: str
    meaning: str
    allocated_by: str
    wire: str
    label: str
    presentation: str | None
    retired: bool
    successors: tuple[str, ...]

    @property
    def binding(self) -> tuple[str, str, str]:
        return self.kind, self.meaning, self.allocated_by


@dataclass(frozen=True, slots=True)
class Snapshot:
    release: str
    symbols: tuple[Symbol, ...]


@dataclass(frozen=True, slots=True)
class Pins:
    source: str
    target: str
    original: str


@dataclass(frozen=True, slots=True)
class Provenance:
    decision: str
    pins: Pins
    record_id: str


@dataclass(frozen=True, slots=True)
class Selection:
    successor: str
    provenance: Provenance | None


@dataclass(frozen=True, slots=True)
class Proposal:
    previous_id: str
    next_id: str
    source_release: str
    target_release: str
    provenance: Provenance


@dataclass(frozen=True, slots=True)
class Outcome:
    status: str
    proposal: Proposal | None = None


def _unique_pairs(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError("Duplicate fixture property")
    return obj


def _read_object(raw: bytes) -> dict[str, Any]:
    value = json.loads(raw.decode("utf-8"), object_pairs_hook=_unique_pairs)
    if not isinstance(value, dict):
        raise ValueError("Expected fixture object")
    return value


def _text(value: object) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError("Expected fixture string")
    return value


def _read_symbol(value: object) -> Symbol:
    if not isinstance(value, dict):
        raise ValueError("Expected symbol object")
    kind = _text(value["kind"])
    retired = value.get("retired", False)
    successors = value.get("successors", [])
    presentation = value.get("presentation")
    if kind not in KINDS or not isinstance(retired, bool) or not isinstance(successors, list):
        raise ValueError("Invalid fixture kind or lifecycle")
    if not retired and successors:
        raise ValueError("Only a tombstone may have successors")
    return Symbol(
        _text(value["id"]),
        kind,
        _text(value["meaning"]),
        _text(value["allocated_by"]),
        _text(value["wire"]),
        _text(value["label"]),
        _text(presentation) if presentation is not None else None,
        retired,
        tuple(_text(item) for item in successors),
    )


def read_snapshot(raw: bytes) -> Snapshot | None:
    try:
        value = _read_object(raw)
        symbols = value["symbols"]
        if not isinstance(symbols, list):
            return None
        return Snapshot(_text(value["release"]), tuple(_read_symbol(row) for row in symbols))
    except (ValueError, KeyError, RecursionError):
        return None


def _fresh_split(old: dict[str, Symbol], new: dict[str, Symbol], row: Symbol) -> bool:
    successors = set(row.successors)
    return (
        len(successors) == len(row.successors)
        and len(successors) >= 2
        and not successors.intersection(old)
        and all(
            key in new and not new[key].retired and new[key].kind == row.kind for key in successors
        )
    )


def _binding_failure(
    old: dict[str, Symbol],
    new: dict[str, Symbol],
    row: Symbol,
) -> str | None:
    later = new[row.id]
    if row.binding != later.binding:
        return "CHANGED_IMMUTABLE_BINDING"
    if row.retired and (not later.retired or row.successors != later.successors):
        return "RETIRED_ID_REUSE"
    if not row.retired and later.retired and not _fresh_split(old, new, later):
        return "INVALID_SPLIT_SUCCESSORS"
    return None


def _retired_links_valid(snapshot: dict[str, Symbol]) -> bool:
    for row in snapshot.values():
        if not row.retired:
            continue
        successors = set(row.successors)
        if (
            len(successors) < 2
            or len(successors) != len(row.successors)
            or row.id in successors
            or any(key not in snapshot or snapshot[key].kind != row.kind for key in successors)
        ):
            return False
    return True


def check_transition(source: Snapshot, target: Snapshot) -> str:
    old = {row.id: row for row in source.symbols}
    new = {row.id: row for row in target.symbols}
    if len(old) != len(source.symbols) or len(new) != len(target.symbols):
        return "DUPLICATE_ID"
    if source.release == target.release:
        return "INVALID_FIXTURE"
    if not _retired_links_valid(old):
        return "INVALID_HISTORICAL_SUCCESSORS"
    if not old.keys() <= new.keys():
        return "MISSING_HISTORICAL_ID"
    if any(new[key].retired for key in new.keys() - old.keys()):
        return "NEW_RETIRED_ID"
    for row in old.values():
        failure = _binding_failure(old, new, row)
        if failure is not None:
            return failure
    if not _retired_links_valid(new):
        return "INVALID_HISTORICAL_SUCCESSORS"
    return "STABLE_ID"


def _original_binding(raw: bytes) -> tuple[str, str] | None:
    try:
        obj = _read_object(raw)
        return _text(obj["record_id"]), _text(obj["symbol_id"])
    except (ValueError, KeyError, RecursionError):
        return None


def _select(
    source: Snapshot,
    target: Snapshot,
    record: tuple[str, str],
    pins: Pins,
    selection: Selection | None,
) -> Outcome:
    record_id, previous = record
    if not any(row.id == previous and not row.retired for row in source.symbols):
        return Outcome("UNKNOWN_SOURCE_SYMBOL")
    registry = {row.id: row for row in target.symbols}
    successors = registry[previous].successors
    if not successors:
        return Outcome("NO_SPLIT_TARGET")
    if selection is None:
        return Outcome("SPLIT_CHOICE_REQUIRED")
    if selection.successor not in successors:
        return Outcome("UNKNOWN_SPLIT_TARGET")
    next_id = selection.successor
    expected_provenance = Provenance(registry[next_id].allocated_by, pins, record_id)
    if selection.provenance != expected_provenance:
        return Outcome("MISSING_PROVENANCE")
    return Outcome(
        "PREVIEW_ONLY",
        Proposal(previous, next_id, source.release, target.release, expected_provenance),
    )


def preview(
    source_bytes: bytes,
    target_bytes: bytes,
    original_bytes: bytes,
    pins: Pins,
    selection: Selection | None,
) -> Outcome:
    """Verify exact pins before parsing. Return a proposal only; never write."""
    actual = Pins(
        *(sha256(raw).hexdigest() for raw in (source_bytes, target_bytes, original_bytes))
    )
    if actual != pins:
        return Outcome("PIN_MISMATCH")
    source = read_snapshot(source_bytes)
    target = read_snapshot(target_bytes)
    record = _original_binding(original_bytes)
    if source is None or target is None or record is None:
        return Outcome("INVALID_FIXTURE")
    status = check_transition(source, target)
    if status != "STABLE_ID":
        return Outcome(status)
    return _select(source, target, record, pins, selection)
