"""Talks to the desktop (classic) Outlook installed on this Windows PC via COM.

No Azure app, no IT consent: it drives the same Outlook you are signed in to.
Safety rules enforced here:
  * nothing is ever sent - drafts are only .Save()d into the Drafts folder;
  * nothing is ever deleted or moved;
  * meeting acceptance is silent (no response mail to the organizer).
"""
from __future__ import annotations

import locale
from datetime import datetime, timedelta

from .models import Email, MeetingResult

# Outlook constants
OL_FOLDER_INBOX = 6
OL_FOLDER_CALENDAR = 9
OL_FOLDER_SENT = 5
OL_MAIL = 43
OL_MEETING_REQUEST = 53
OL_MEETING_CANCEL = 54
OL_MEETING_ACCEPTED = 3
OL_RESPONSE_ORGANIZED = 1
OL_RESPONSE_TENTATIVE = 2
OL_RESPONSE_ACCEPTED = 3
OL_RESPONSE_NOT_RESPONDED = 5
OL_BUSY = 2
OL_OOF = 3
OL_TENTATIVE = 1
OL_DISCARD = 1
PR_SMTP = "http://schemas.microsoft.com/mapi/proptag/0x39FE001E"


def _naive(dt) -> datetime:
    """pywin32 returns tz-tagged datetimes for Outlook local times; strip the tag
    so every comparison is done in the same (local) clock."""
    return datetime(dt.year, dt.month, dt.day, dt.hour, dt.minute, dt.second)


def _safe(fn, default=""):
    try:
        v = fn()
        return v if v is not None else default
    except Exception:
        return default


class OutlookBackend:
    def __init__(self):
        try:
            import win32com.client  # noqa: F401  (pywin32)
        except ImportError as e:
            raise RuntimeError("חסרה החבילה pywin32. הרץ: pip install pywin32") from e
        import win32com.client
        try:
            self.app = win32com.client.Dispatch("Outlook.Application")
            self.ns = self.app.GetNamespace("MAPI")
        except Exception as e:
            raise RuntimeError(
                "לא הצלחתי להתחבר ל-Outlook. הסוכן צריך את Outlook הקלאסי (דסקטופ) מותקן ומחובר לתיבה. "
                "New Outlook ו-Outlook בדפדפן לא תומכים בחיבור הזה."
            ) from e
        self.inbox = self.ns.GetDefaultFolder(OL_FOLDER_INBOX)
        self.calendar = self.ns.GetDefaultFolder(OL_FOLDER_CALENDAR)
        self.my_address = self._my_address()
        locale.setlocale(locale.LC_TIME, "")  # Outlook Restrict() expects the Windows date format

    # ---------- reading ----------
    def _my_address(self) -> str:
        ae = _safe(lambda: self.ns.CurrentUser.AddressEntry, None)
        if ae is None:
            return ""
        exu = _safe(lambda: ae.GetExchangeUser(), None)
        return (_safe(lambda: exu.PrimarySmtpAddress) if exu else _safe(lambda: ae.Address)).lower()

    @staticmethod
    def _sender_smtp(item) -> str:
        if _safe(lambda: item.SenderEmailType) == "EX":
            exu = _safe(lambda: item.Sender.GetExchangeUser(), None)
            if exu:
                return _safe(lambda: exu.PrimarySmtpAddress)
        return _safe(lambda: item.SenderEmailAddress)

    def _where_am_i(self, item) -> str:
        if not self.my_address:
            return "to"
        try:
            for r in item.Recipients:
                addr = _safe(lambda: r.PropertyAccessor.GetProperty(PR_SMTP)) or _safe(lambda: r.Address)
                if addr and addr.lower() == self.my_address:
                    return {1: "to", 2: "cc"}.get(r.Type, "bcc_or_list")
        except Exception:
            return "to"
        return "bcc_or_list"

    def list_inbox(self) -> list[Email]:
        items = self.inbox.Items
        items.Sort("[ReceivedTime]", True)
        out: list[Email] = []
        for item in items:
            cls = _safe(lambda: item.Class, 0)
            if cls not in (OL_MAIL, OL_MEETING_REQUEST, OL_MEETING_CANCEL):
                continue  # read receipts, NDRs, etc.
            e = Email(
                id=item.EntryID,
                subject=_safe(lambda: item.Subject),
                sender_name=_safe(lambda: item.SenderName),
                sender_email=self._sender_smtp(item),
                to=_safe(lambda: item.To),
                cc=_safe(lambda: item.CC),
                received=_naive(item.ReceivedTime),
                body=_safe(lambda: item.Body),
                unread=bool(_safe(lambda: item.UnRead, False)),
                importance=_safe(lambda: item.Importance, 1),
                attachments=[_safe(lambda a=a: a.FileName) for a in _safe(lambda: item.Attachments, [])],
                i_am_in=self._where_am_i(item),
            )
            if cls in (OL_MEETING_REQUEST, OL_MEETING_CANCEL):
                e.is_meeting_request = True
                e.meeting_kind = "cancel" if cls == OL_MEETING_CANCEL else "request"
                appt = _safe(lambda: item.GetAssociatedAppointment(False), None)
                if appt is not None:
                    e.meeting_start = _naive(appt.Start)
                    e.meeting_end = _naive(appt.End)
                    e.meeting_location = _safe(lambda: appt.Location)
            out.append(e)
        return out

    def sent_samples(self, n: int) -> list[str]:
        """Last n mails you wrote (top part only, without the quoted thread)."""
        items = self.ns.GetDefaultFolder(OL_FOLDER_SENT).Items
        items.Sort("[SentOn]", True)
        samples = []
        for item in items:
            if len(samples) >= n:
                break
            body = _safe(lambda: item.Body)
            for marker in ("\nFrom:", "\nמאת:", "\n-----Original", "\n________________"):
                if marker in body:
                    body = body.split(marker)[0]
            body = body.strip()
            if 20 < len(body) < 2500:
                samples.append(body)
        return samples

    # ---------- writing (drafts / categories) ----------
    def _get(self, email_id: str):
        return self.ns.GetItemFromID(email_id)

    def create_reply_draft(self, email_id: str, text: str, reply_all: bool, signature: str) -> None:
        item = self._get(email_id)
        reply = item.ReplyAll() if reply_all else item.Reply()
        html_text = "<br>".join(_esc(line) for line in (text.strip() + "\n\n" + signature).split("\n"))
        reply.HTMLBody = (
            f'<div dir="rtl" style="font-family:Arial,sans-serif;font-size:11pt">{html_text}</div><br>'
            + reply.HTMLBody
        )
        reply.Save()  # -> Drafts folder. Never .Send()

    def add_category(self, email_id: str, category: str) -> None:
        item = self._get(email_id)
        existing = [c.strip() for c in (item.Categories or "").split(",") if c.strip()]
        if category not in existing:
            item.Categories = ", ".join(existing + [category])
            item.Save()

    # ---------- meetings ----------
    def _fmt(self, dt: datetime) -> str:
        return dt.strftime("%x %H:%M")

    def find_conflicts(self, email: Email) -> tuple[bool, list[str]]:
        """Returns (check_ok, conflicting meeting descriptions).
        check_ok=False means we could not verify -> the caller must NOT accept."""
        start, end = email.meeting_start, email.meeting_end
        if not start or not end:
            return False, []
        day_start = datetime(start.year, start.month, start.day)
        day_end = day_start + timedelta(days=1)
        try:
            items = self.calendar.Items
            items.IncludeRecurrences = True
            items.Sort("[Start]")
            flt = f"[Start] < '{self._fmt(day_end)}' AND [End] > '{self._fmt(day_start)}'"
            restricted = items.Restrict(flt)
        except Exception:
            return False, []

        own = _safe(lambda: self._get(email.id).GetAssociatedAppointment(False), None)
        own_gid = _safe(lambda: own.GlobalAppointmentID) if own is not None else ""

        conflicts, saw_self, n_results, all_in_day = [], False, 0, True
        for appt in restricted:
            n_results += 1
            a_start, a_end = _naive(appt.Start), _naive(appt.End)
            if not (a_start < day_end and a_end > day_start):
                all_in_day = False
                continue
            subject = _safe(lambda: appt.Subject)
            if own_gid and _safe(lambda: appt.GlobalAppointmentID) == own_gid:
                saw_self = True  # the invite itself sits on the calendar as tentative
                continue
            if not (a_start < end and a_end > start):
                continue
            busy = _safe(lambda: appt.BusyStatus, 0)
            resp = _safe(lambda: appt.ResponseStatus, 0)
            really_busy = busy in (OL_BUSY, OL_OOF) or (busy == OL_TENTATIVE and resp == OL_RESPONSE_TENTATIVE)
            if really_busy and resp != OL_RESPONSE_NOT_RESPONDED:
                conflicts.append(f"{a_start:%H:%M}-{a_end:%H:%M} {subject}")
        # Self-check that the date filter was understood correctly. If Outlook
        # returned nothing at all, or items from other days, we can't trust a
        # "no conflict" answer -> report as unverified and let the user decide.
        check_ok = all_in_day and (saw_self or n_results > 0)
        return check_ok, conflicts

    def accept_meeting_silently(self, email_id: str) -> None:
        item = self._get(email_id)
        appt = item.GetAssociatedAppointment(True)
        response = appt.Respond(OL_MEETING_ACCEPTED, True)  # fNoUI=True
        if response is not None:
            try:
                response.Close(OL_DISCARD)  # do NOT send a response to the organizer
            except Exception:
                pass
        appt.Save()

    def meeting_already_answered(self, email_id: str) -> bool:
        item = self._get(email_id)
        appt = _safe(lambda: item.GetAssociatedAppointment(False), None)
        if appt is None:
            return False
        return _safe(lambda: appt.ResponseStatus, 0) in (OL_RESPONSE_ACCEPTED, OL_RESPONSE_ORGANIZED)


def _esc(s: str) -> str:
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
