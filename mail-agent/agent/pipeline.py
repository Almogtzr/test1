"""One run of the agent: read inbox -> meetings -> analyze -> drafts/categories."""
from __future__ import annotations

import logging
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime

from .analyzer import Analyzer, rule_based
from .models import Analysis, MeetingResult, ProcessedEmail
from .state import State

log = logging.getLogger("mail-agent")


def handle_meeting(backend, pe: ProcessedEmail, cfg: dict, state: State) -> None:
    e = pe.email
    prev = state.get(e.id).get("meeting_status")
    if prev == "accepted":
        pe.meeting = MeetingResult("accepted", "אושר בריצה קודמת")
        return
    if e.meeting_kind == "cancel":
        pe.meeting = MeetingResult("cancelled", "הפגישה בוטלה על ידי המארגן")
        return
    if backend.meeting_already_answered(e.id):
        pe.meeting = MeetingResult("already_answered", "כבר נענה")
        return
    ok, conflicts = backend.find_conflicts(e)
    if not ok:
        pe.meeting = MeetingResult("unknown", "לא הצלחתי לבדוק את היומן - צריך החלטה שלך")
    elif conflicts:
        pe.meeting = MeetingResult("conflict", "יש התנגשות ביומן - צריך החלטה שלך", conflicts)
    elif not cfg["accept_meetings"]:
        pe.meeting = MeetingResult("dry_run", "אישור זימונים כבוי בהגדרות")
    elif cfg["dry_run"]:
        pe.meeting = MeetingResult("dry_run", "מצב ניסיון: היה מאושר בשקט")
    else:
        backend.accept_meeting_silently(e.id)
        pe.meeting = MeetingResult("accepted", "אושר בשקט (בלי שליחת תשובה למארגן)")
        state.update(e.id, meeting_status="accepted")
    log.info("meeting %s -> %s", e.subject, pe.meeting.status)


def run(backend, cfg: dict, state: State, analyzer: Analyzer | None) -> list[ProcessedEmail]:
    emails = backend.list_inbox()
    log.info("inbox: %d items", len(emails))
    state.prune({e.id for e in emails})
    processed = [ProcessedEmail(e) for e in emails]
    today = datetime.now().strftime("%Y-%m-%d (%A)")

    # 1) Meetings (rule-based, no AI needed)
    for pe in processed:
        if pe.email.is_meeting_request:
            try:
                handle_meeting(backend, pe, cfg, state)
            except Exception as ex:  # one bad item must not stop the run
                pe.error = f"זימון: {ex}"
                log.exception("meeting failed: %s", pe.email.subject)

    # 2) Analysis: cached -> rule -> model (in parallel; COM is not touched here)
    to_analyze = []
    for pe in processed:
        if pe.email.is_meeting_request:
            continue
        cached = state.get(pe.email.id).get("analysis")
        if cached:
            pe.analysis = Analysis.from_dict(cached)
        elif (rule := rule_based(pe.email, cfg)) is not None:
            pe.analysis = rule
            state.update(pe.email.id, analysis=rule.to_dict())
        else:
            to_analyze.append(pe)

    if to_analyze:
        if analyzer is None:
            raise RuntimeError("יש מיילים לניתוח אבל אין חיבור ל-Claude (ANTHROPIC_API_KEY)")
        log.info("analyzing %d new emails with %s", len(to_analyze), cfg["model"])
        with ThreadPoolExecutor(max_workers=cfg["parallel_requests"]) as pool:
            futures = {pool.submit(analyzer.analyze, pe.email, today): pe for pe in to_analyze}
            for fut in as_completed(futures):
                pe = futures[fut]
                try:
                    pe.analysis = fut.result()
                    state.update(pe.email.id, analysis=pe.analysis.to_dict())
                except Exception as ex:
                    pe.error = f"ניתוח: {ex}"
                    log.error("analysis failed for %r: %s", pe.email.subject, ex)

    # 3) Outlook actions (back on the main thread)
    signature = cfg["user"].get("signature", "")
    for pe in processed:
        st = state.get(pe.email.id)
        pe.draft_created = bool(st.get("draft_created"))
        a = pe.analysis
        if cfg["dry_run"]:
            continue
        try:
            if a and a.needs_reply and a.reply_option_1 and cfg["create_drafts"] and not pe.draft_created:
                backend.create_reply_draft(pe.email.id, a.reply_option_1, a.reply_all, signature)
                pe.draft_created = True
                state.update(pe.email.id, draft_created=True)
            if cfg["apply_categories"] and not st.get("category_applied"):
                cat = "זימון" if pe.email.is_meeting_request else (a.category if a else None)
                if cat:
                    backend.add_category(pe.email.id, f"{cfg['category_prefix']}: {cat}")
                    state.update(pe.email.id, category_applied=True)
        except Exception as ex:
            pe.error = (pe.error + " | " if pe.error else "") + f"Outlook: {ex}"
            log.exception("outlook action failed: %s", pe.email.subject)

    state.save()
    return processed
