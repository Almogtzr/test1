import json
import re
import sys
from pathlib import Path
from types import SimpleNamespace

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from agent.analyzer import Analyzer, SCHEMA  # noqa: E402
from agent.config import load_config  # noqa: E402
from agent.demo_backend import DemoBackend  # noqa: E402
from agent.fake_analyzer import FakeAnalyzer  # noqa: E402
from agent.pipeline import run  # noqa: E402
from agent.report import build_report  # noqa: E402
from agent.state import State  # noqa: E402


def cfg(tmp_path, **over):
    c = load_config(str(tmp_path / "none.json"))
    c["state_file"] = str(tmp_path / "state.json")
    c.update(over)
    return c


def test_dry_run_changes_nothing(tmp_path):
    b = DemoBackend()
    run(b, cfg(tmp_path, dry_run=True), State(str(tmp_path / "state.json")), FakeAnalyzer())
    assert b.actions == []


def test_live_run_drafts_and_meetings(tmp_path):
    b, c = DemoBackend(), cfg(tmp_path, dry_run=False)
    res = run(b, c, State(c["state_file"]), FakeAnalyzer())
    drafts = sorted(a for a in b.actions if a.startswith("draft:"))
    assert drafts == ["draft:demo-1", "draft:demo-4"]          # only mails that need a reply
    assert "accept:demo-5" in b.actions                         # free slot -> accepted
    assert "accept:demo-6" not in b.actions                     # conflict -> user decides
    by_id = {p.email.id: p for p in res}
    assert by_id["demo-6"].meeting.status == "conflict"
    # Action items from a CC'd summary are still extracted
    assert by_id["demo-2"].analysis.action_items


def test_second_run_does_not_duplicate(tmp_path):
    c = cfg(tmp_path, dry_run=False)
    b1 = DemoBackend()
    run(b1, c, State(c["state_file"]), FakeAnalyzer())
    b2 = DemoBackend()
    b2.meeting_already_answered = lambda i: i == "demo-5"
    run(b2, c, State(c["state_file"]), FakeAnalyzer())
    assert not [a for a in b2.actions if a.startswith(("draft:", "accept:", "category:"))]


def test_unverifiable_calendar_is_not_accepted(tmp_path):
    b, c = DemoBackend(), cfg(tmp_path, dry_run=False)
    b.find_conflicts = lambda e: (False, [])
    res = run(b, c, State(c["state_file"]), FakeAnalyzer())
    assert not [a for a in b.actions if a.startswith("accept:")]
    assert {p.meeting.status for p in res if p.meeting} == {"unknown"}


def test_analysis_error_does_not_stop_run(tmp_path):
    class Boom(FakeAnalyzer):
        def analyze(self, email, today):
            if email.id == "demo-1":
                raise RuntimeError("API down")
            return super().analyze(email, today)
    b, c = DemoBackend(), cfg(tmp_path, dry_run=False)
    res = run(b, c, State(c["state_file"]), Boom())
    assert {p.email.id: p for p in res}["demo-1"].error
    assert "draft:demo-4" in b.actions
    assert "שגיאה" in build_report(res, c, "t")


def test_outlook_backend_never_sends_deletes_or_moves():
    src = (ROOT / "agent" / "outlook_backend.py").read_text(encoding="utf-8")
    code = "\n".join(l.split("#")[0] for l in src.splitlines())
    assert not re.search(r"\.(Send|Delete|Move)\(", code)


def test_analyzer_request_shape(tmp_path):
    captured = {}
    payload = {"category": "לטיפול", "priority": "בינונית", "summary": "s", "needs_reply": True,
               "reply_all": False, "reply_option_1": "א", "reply_option_2": "ב",
               "action_items": [{"task": "t", "due": ""}], "why": "w"}

    def create(**kw):
        captured.update(kw)
        return SimpleNamespace(stop_reason="end_turn",
                               content=[SimpleNamespace(type="text", text=json.dumps(payload, ensure_ascii=False))])
    client = SimpleNamespace(beta=SimpleNamespace(messages=SimpleNamespace(create=create)))
    a = Analyzer(cfg(tmp_path), client=client).analyze(DemoBackend().emails[0], "2026-11-30")
    assert a.reply_option_1 == "א" and a.action_items[0].task == "t"
    assert captured["model"] == "claude-opus-5-5"
    assert captured["output_config"]["format"]["schema"] is SCHEMA
    assert captured["system"][0]["cache_control"] == {"type": "ephemeral"}
    assert "דנה" in captured["messages"][0]["content"]
