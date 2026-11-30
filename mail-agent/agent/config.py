"""Loads config.json (falls back to config.example.json defaults)."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

DEFAULTS = {
    "user": {
        "name": "",
        "role": "",
        "context": "",
        "tone": "מקצועי, ענייני וחברי. משפטים קצרים. בלי חנופה ובלי מילוי.",
        "signature": "בברכה,",
        "key_people": [],
    },
    "model": "claude-opus-5-5",
    "effort": "medium",
    "use_fallbacks": True,
    "parallel_requests": 4,
    "max_body_chars": 15000,
    "dry_run": True,
    "create_drafts": True,
    "accept_meetings": True,
    "apply_categories": True,
    "category_prefix": "סוכן",
    "learn_style": False,
    "style_samples": 15,
    "no_reply_sender_patterns": [
        "noreply", "no-reply", "donotreply", "do-not-reply",
        "notification", "mailer-daemon", "newsletter",
    ],
    "report_dir": "reports",
    "state_file": "state.json",
    "open_report_in_browser": True,
}


def _merge(base: dict, override: dict) -> dict:
    out = dict(base)
    for k, v in override.items():
        if isinstance(v, dict) and isinstance(out.get(k), dict):
            out[k] = _merge(out[k], v)
        else:
            out[k] = v
    return out


def load_config(path: str | None = None) -> dict:
    cfg_path = Path(path) if path else ROOT / "config.json"
    cfg = dict(DEFAULTS)
    if cfg_path.exists():
        with open(cfg_path, encoding="utf-8") as f:
            cfg = _merge(cfg, json.load(f))
    # Resolve relative paths against the project folder, not the cwd
    # (Task Scheduler starts in C:\Windows\System32).
    for key in ("report_dir", "state_file"):
        p = Path(cfg[key])
        cfg[key] = str(p if p.is_absolute() else ROOT / p)
    return cfg
