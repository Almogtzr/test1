"""Mail agent - entry point.

    python run_agent.py            # real run against Outlook (respects dry_run in config.json)
    python run_agent.py --demo     # sample mailbox, no Outlook needed
    python run_agent.py --live     # override dry_run=false for this run
"""
from __future__ import annotations

import argparse
import logging
import os
import sys
import webbrowser
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from agent.config import load_config, ROOT  # noqa: E402
from agent.pipeline import run  # noqa: E402
from agent.report import write_report  # noqa: E402
from agent.state import State  # noqa: E402


def main() -> int:
    p = argparse.ArgumentParser(description="סוכן מייל ל-Outlook")
    p.add_argument("--demo", action="store_true", help="תיבת דוגמה, בלי Outlook")
    p.add_argument("--live", action="store_true", help="ביצוע אמיתי (טיוטות/זימונים) גם אם dry_run=true בהגדרות")
    p.add_argument("--config", help="נתיב לקובץ הגדרות")
    p.add_argument("--no-open", action="store_true", help="לא לפתוח את הדוח בדפדפן")
    args = p.parse_args()

    cfg = load_config(args.config)
    if args.live:
        cfg["dry_run"] = False

    log_dir = ROOT / "logs"
    log_dir.mkdir(exist_ok=True)
    logging.basicConfig(
        level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s",
        handlers=[logging.FileHandler(log_dir / f"agent_{datetime.now():%Y-%m}.log", encoding="utf-8"),
                  logging.StreamHandler()],
    )
    log = logging.getLogger("mail-agent")

    if args.demo:
        from agent.demo_backend import DemoBackend
        backend = DemoBackend()
        cfg["state_file"] = str(ROOT / "state.demo.json")
    else:
        from agent.outlook_backend import OutlookBackend
        backend = OutlookBackend()

    analyzer = None
    if os.environ.get("ANTHROPIC_API_KEY"):
        from agent.analyzer import Analyzer
        style = backend.sent_samples(cfg["style_samples"]) if cfg["learn_style"] else None
        analyzer = Analyzer(cfg, style)
    elif args.demo:
        from agent.fake_analyzer import FakeAnalyzer
        log.warning("אין ANTHROPIC_API_KEY - הדמו רץ עם ניתוח מדומה")
        analyzer = FakeAnalyzer()

    label = "בוקר" if datetime.now().hour < 12 else "סוף יום"
    if args.demo:
        label += " (דמו)"
    processed = run(backend, cfg, State(cfg["state_file"]), analyzer)
    path = write_report(processed, cfg, label)
    log.info("report: %s", path)
    print(f"\nהדוח נשמר: {path}")
    if cfg["open_report_in_browser"] and not args.no_open:
        webbrowser.open(path.resolve().as_uri())
    return 0


if __name__ == "__main__":
    sys.exit(main())
