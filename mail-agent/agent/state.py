"""Remembers what was already handled, so the 17:00 run does not re-analyze
or re-draft the mails from the 08:00 run (and API cost stays low)."""
from __future__ import annotations

import json
import os
from datetime import datetime
from pathlib import Path


class State:
    def __init__(self, path: str):
        self.path = Path(path)
        self.data: dict = {"emails": {}}
        if self.path.exists():
            try:
                self.data = json.loads(self.path.read_text(encoding="utf-8"))
            except (json.JSONDecodeError, OSError):
                # Corrupt state is not fatal - keep a copy and start fresh.
                self.path.rename(self.path.with_suffix(".corrupt.json"))
        self.data.setdefault("emails", {})

    def get(self, email_id: str) -> dict:
        return self.data["emails"].get(email_id, {})

    def update(self, email_id: str, **fields) -> None:
        entry = self.data["emails"].setdefault(email_id, {})
        entry.update(fields)
        entry["updated_at"] = datetime.now().isoformat(timespec="seconds")

    def prune(self, live_ids: set[str]) -> None:
        """Forget mails that are no longer in the inbox (moved/deleted)."""
        self.data["emails"] = {k: v for k, v in self.data["emails"].items() if k in live_ids}

    def save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(self.data, ensure_ascii=False, indent=1), encoding="utf-8")
        os.replace(tmp, self.path)
