"""Builds a self-contained Hebrew RTL HTML dashboard for a run (no external files)."""
from __future__ import annotations

import html
from datetime import datetime
from pathlib import Path

from .models import CATEGORIES, ProcessedEmail

PRIO_ORDER = {"גבוהה": 0, "בינונית": 1, "נמוכה": 2}
CAT_ORDER = {c: i for i, c in enumerate(CATEGORIES)}
CAT_CLASS = {"דחוף": "urgent", "לטיפול": "todo", "לידיעה": "info", "זימון": "meet",
             "אוטומטי": "auto", "לא רלוונטי": "irrelevant"}
MEETING_LABEL = {
    "accepted": ("אושר בשקט", "ok"), "dry_run": ("היה מאושר (ניסיון)", "ok"),
    "conflict": ("התנגשות - החלטה שלך", "warn"), "unknown": ("לא נבדק - החלטה שלך", "warn"),
    "cancelled": ("בוטל", "muted"), "already_answered": ("כבר נענה", "muted"),
}

e_ = lambda s: html.escape(str(s or ""))


HEB_DAYS = ["שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת", "ראשון"]


def _day(dt) -> str:
    return f"יום {HEB_DAYS[dt.weekday()]}"


def _nl(s: str) -> str:
    return e_(s).replace("\n", "<br>")


def _category(pe: ProcessedEmail) -> str:
    if pe.email.is_meeting_request:
        return "זימון"
    return pe.analysis.category if pe.analysis else "לטיפול"


def build_report(processed: list[ProcessedEmail], cfg: dict, run_label: str) -> str:
    now = datetime.now()
    decisions = [pe for pe in processed if pe.meeting and pe.meeting.status in ("conflict", "unknown", "cancelled")]
    errors = [pe for pe in processed if pe.error]
    need_reply = [pe for pe in processed if pe.analysis and pe.analysis.needs_reply]
    accepted = [pe for pe in processed if pe.meeting and pe.meeting.status in ("accepted", "dry_run")]
    actions = [(pe, a) for pe in processed if pe.analysis for a in pe.analysis.action_items]
    actions.sort(key=lambda x: (x[1].due or "9999", PRIO_ORDER.get(x[0].analysis.priority, 3)))

    def sort_key(pe):
        prio = pe.analysis.priority if pe.analysis else "בינונית"
        return (CAT_ORDER.get(_category(pe), 9), PRIO_ORDER.get(prio, 3), -pe.email.received.timestamp())

    # ---- decisions ----
    dec_html = ""
    for pe in decisions:
        m = pe.meeting
        when = f"{pe.email.meeting_start:%d/%m %H:%M}-{pe.email.meeting_end:%H:%M}" if pe.email.meeting_start else ""
        conf = "".join(f"<li>{e_(c)}</li>" for c in m.conflicts)
        dec_html += f"""<div class="dec"><div><b>{e_(pe.email.subject)}</b> · {e_(pe.email.sender_name)} · {when}</div>
<div class="muted">{e_(m.detail)}</div>{f'<ul class="conf">מתנגש עם:{conf}</ul>' if conf else ''}</div>"""
    for pe in errors:
        dec_html += f"""<div class="dec err"><div><b>{e_(pe.email.subject)}</b> · {e_(pe.email.sender_name)}</div>
<div class="muted">שגיאה: {e_(pe.error)} - כדאי לעבור על המייל ידנית.</div></div>"""

    # ---- action items ----
    act_rows = "".join(
        f"""<tr><td><input type="checkbox" data-k="{e_(pe.email.id)}|{i}"></td><td>{e_(a.task)}</td>
<td class="nowrap">{e_(a.due) or '—'}</td><td>{e_(pe.email.subject)}<div class="muted">{e_(pe.email.sender_name)}</div></td></tr>"""
        for i, (pe, a) in enumerate(actions))

    # ---- email cards ----
    cards = ""
    for pe in sorted(processed, key=sort_key):
        cat = _category(pe)
        a, em = pe.analysis, pe.email
        badges = f'<span class="b {CAT_CLASS.get(cat, "info")}">{e_(cat)}</span>'
        if a:
            badges += f'<span class="b prio">{e_(a.priority)}</span>'
        if em.unread:
            badges += '<span class="b unread">לא נקרא</span>'
        if pe.meeting:
            lbl, cls = MEETING_LABEL.get(pe.meeting.status, (pe.meeting.status, "muted"))
            badges += f'<span class="b {cls}">{e_(lbl)}</span>'
        body = ""
        if em.is_meeting_request and em.meeting_start:
            body += f'<p>{_day(em.meeting_start)} {em.meeting_start:%d/%m %H:%M}-{em.meeting_end:%H:%M} · {e_(em.meeting_location)}</p>'
        if a:
            body += f"<p>{e_(a.summary)}</p>"
            if a.needs_reply:
                draft_note = "נשמרה כטיוטה ב-Outlook" if pe.draft_created else "טיוטה לא נשמרה - מצב ניסיון"
                body += f"""<details><summary>הצעות תשובה{' · לכולם' if a.reply_all else ''}</summary>
<div class="reply"><div class="rh">הצעה 1 <span class="muted">({draft_note})</span>
<button class="cp">העתק</button></div><div class="rt">{_nl(a.reply_option_1)}</div></div>
<div class="reply"><div class="rh">הצעה 2 <button class="cp">העתק</button></div><div class="rt">{_nl(a.reply_option_2)}</div></div>
</details>"""
        cards += f"""<article class="card" data-cat="{e_(cat)}">
<div class="top"><h3>{e_(em.subject) or '(ללא נושא)'}</h3><span class="muted nowrap">{em.received:%d/%m %H:%M}</span></div>
<div class="muted">{e_(em.sender_name)} · <bdi>{e_(em.sender_email)}</bdi></div>
<div class="badges">{badges}</div>{body}</article>"""

    counts = {c: sum(1 for pe in processed if _category(pe) == c) for c in CATEGORIES}
    chips = '<button class="chip on" data-f="">הכול ({})</button>'.format(len(processed)) + "".join(
        f'<button class="chip" data-f="{e_(c)}">{e_(c)} ({n})</button>' for c, n in counts.items() if n)
    mode = '<span class="b warn">מצב ניסיון - לא בוצעו שינויים ב-Outlook</span>' if cfg["dry_run"] else ""

    return f"""<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>דוח מייל {now:%d/%m %H:%M}</title>
<style>
:root{{--bg:#f6f7f9;--card:#fff;--fg:#1d2433;--muted:#6b7280;--line:#e5e7eb;--accent:#2563eb;
--urgent:#dc2626;--todo:#d97706;--info:#2563eb;--meet:#7c3aed;--auto:#6b7280;--ok:#16a34a;--warn:#d97706}}
@media (prefers-color-scheme:dark){{:root{{--bg:#0f1420;--card:#171e2d;--fg:#e5e9f0;--muted:#94a3b8;--line:#273246}}}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:var(--fg);font:15px/1.55 "Segoe UI",Arial,sans-serif}}
main{{max-width:1100px;margin:0 auto;padding:20px 16px 60px}}h1{{margin:0 0 4px;font-size:24px}}
h2{{font-size:18px;margin:28px 0 10px}}.muted{{color:var(--muted);font-size:13px}}.nowrap{{white-space:nowrap}}
.kpis{{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:16px}}
.kpi{{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px 14px}}
.kpi .n{{font-size:28px;font-weight:700}}.kpi.alert .n{{color:var(--warn)}}
.dec{{background:var(--card);border:1px solid var(--line);border-inline-start:4px solid var(--warn);border-radius:8px;padding:10px 12px;margin-bottom:8px}}
.dec.err{{border-inline-start-color:var(--urgent)}}.conf{{margin:6px 0 0;font-size:13px}}
table{{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--line);border-radius:10px;overflow:hidden}}
td,th{{padding:8px 10px;border-bottom:1px solid var(--line);text-align:start;vertical-align:top}}th{{font-size:13px;color:var(--muted)}}
tr.done td{{opacity:.45;text-decoration:line-through}}
.chips{{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}}
.chip{{border:1px solid var(--line);background:var(--card);color:var(--fg);border-radius:999px;padding:4px 12px;cursor:pointer;font:inherit;font-size:13px}}
.chip.on{{background:var(--accent);color:#fff;border-color:var(--accent)}}
.card{{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin-bottom:10px}}
.top{{display:flex;justify-content:space-between;gap:10px}}.card h3{{margin:0;font-size:16px}}.card p{{margin:8px 0 0}}
.badges{{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}}
.b{{font-size:12px;border-radius:6px;padding:1px 8px;border:1px solid currentColor}}
.urgent{{color:var(--urgent)}}.todo{{color:var(--todo)}}.info{{color:var(--info)}}.meet{{color:var(--meet)}}
.auto,.irrelevant,.muted.b,.prio{{color:var(--muted)}}.ok{{color:var(--ok)}}.warn{{color:var(--warn)}}.unread{{color:var(--accent)}}
details{{margin-top:8px}}summary{{cursor:pointer;color:var(--accent)}}
.reply{{border:1px solid var(--line);border-radius:8px;margin-top:8px}}.rh{{padding:6px 10px;border-bottom:1px solid var(--line);font-size:13px;display:flex;gap:8px;align-items:center}}
.rt{{padding:10px}}.cp{{margin-inline-start:auto;font:inherit;font-size:12px;cursor:pointer;border:1px solid var(--line);background:transparent;color:var(--fg);border-radius:6px;padding:2px 10px}}
.empty{{color:var(--muted);font-style:italic}}
</style></head><body><main>
<h1>דוח מייל · {e_(run_label)}</h1><div class="muted">{_day(now)} {now:%d/%m/%Y %H:%M} {mode}</div>
<div class="kpis">
<div class="kpi"><div class="n">{len(processed)}</div><div class="muted">פריטים בדואר נכנס</div></div>
<div class="kpi"><div class="n">{len(need_reply)}</div><div class="muted">דורשים תשובה (טיוטות)</div></div>
<div class="kpi"><div class="n">{len(actions)}</div><div class="muted">משימות שחולצו</div></div>
<div class="kpi"><div class="n">{len(accepted)}</div><div class="muted">זימונים אושרו</div></div>
<div class="kpi {'alert' if decisions or errors else ''}"><div class="n">{len(decisions) + len(errors)}</div><div class="muted">צריך החלטה שלך</div></div>
</div>
<h2>צריך החלטה שלך</h2>{dec_html or '<div class="empty">אין - הכול מטופל.</div>'}
<h2>משימות (Action Items)</h2>
{f'<table><thead><tr><th></th><th>משימה</th><th>יעד</th><th>מקור</th></tr></thead><tbody>{act_rows}</tbody></table>' if actions else '<div class="empty">לא חולצו משימות.</div>'}
<h2>כל המיילים</h2><div class="chips">{chips}</div><div id="cards">{cards}</div>
</main><script>
const KEY="mail-agent-done";let done={{}};try{{done=JSON.parse(localStorage.getItem(KEY)||"{{}}")}}catch(e){{}}
document.querySelectorAll('input[data-k]').forEach(cb=>{{const k=cb.dataset.k;cb.checked=!!done[k];
cb.closest('tr').classList.toggle('done',cb.checked);cb.onchange=()=>{{done[k]=cb.checked;cb.closest('tr').classList.toggle('done',cb.checked);
try{{localStorage.setItem(KEY,JSON.stringify(done))}}catch(e){{}}}}}});
document.querySelectorAll('.chip').forEach(ch=>ch.onclick=()=>{{document.querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));
ch.classList.add('on');const f=ch.dataset.f;document.querySelectorAll('.card').forEach(c=>c.style.display=(!f||c.dataset.cat===f)?'':'none')}});
document.querySelectorAll('.cp').forEach(b=>b.onclick=()=>{{const t=b.closest('.reply').querySelector('.rt').innerText;
navigator.clipboard.writeText(t).then(()=>{{b.textContent='הועתק ✓';setTimeout(()=>b.textContent='העתק',1500)}})}});
</script></body></html>"""


def write_report(processed, cfg, run_label) -> Path:
    out_dir = Path(cfg["report_dir"])
    out_dir.mkdir(parents=True, exist_ok=True)
    content = build_report(processed, cfg, run_label)
    path = out_dir / f"report_{datetime.now():%Y-%m-%d_%H%M}.html"
    path.write_text(content, encoding="utf-8")
    (out_dir / "latest.html").write_text(content, encoding="utf-8")
    return path
