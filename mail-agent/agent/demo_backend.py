"""Fake mailbox with sample mails, for trying the agent without Outlook
(`python run_agent.py --demo`). Records what it *would* have done."""
from __future__ import annotations

from datetime import datetime, timedelta

from .models import Email


def _sample_emails(now: datetime) -> list[Email]:
    d = lambda h: now - timedelta(hours=h)
    tomorrow = (now + timedelta(days=1)).replace(minute=0, second=0, microsecond=0)
    return [
        Email("demo-1", "דרוש אישור לתקציב רבעון 1 - עד יום חמישי", "דנה כהן", "dana@example.org",
              "אני", "", d(2),
              "היי,\nמצרפת את טבלת התקציב לרבעון הראשון. אני צריכה את האישור שלך עד יום חמישי כדי להעביר לכספים.\n"
              "יש שני סעיפים שדורשים החלטה: הרחבת רישיונות (12,000 ש\"ח) והדרכה חיצונית (8,500 ש\"ח).\nתודה, דנה",
              unread=True, importance=2, attachments=["תקציב Q1.xlsx"]),
        Email("demo-2", "סיכום ישיבת צוות", "יוסי לוי", "yossi@example.org", "צוות", "אני", d(5),
              "שלום לכולם,\nסיכום קצר: 1. הפרויקט בלוח זמנים. 2. אלמוג - לשלוח עדכון סטטוס למנהלת עד יום ראשון. "
              "3. הישיבה הבאה בעוד שבועיים.\nיוסי", i_am_in="cc"),
        Email("demo-3", "Weekly digest", "Newsletter", "newsletter@vendor.com", "אני", "", d(8),
              "This week's top stories...", i_am_in="bcc_or_list"),
        Email("demo-4", "שאלה לגבי ההרשאות במערכת", "מיכל אברהם", "michal@example.org", "אני", "", d(20),
              "אהלן, ניסיתי להיכנס למערכת הדיווח ואין לי הרשאה. למי אני צריכה לפנות? או שאתה יכול לפתוח לי?\nמיכל",
              unread=True),
        Email("demo-5", "זימון: סנכרון שבועי", "רון", "ron@example.org", "אני", "", d(1), "",
              is_meeting_request=True, meeting_kind="request",
              meeting_start=tomorrow.replace(hour=10), meeting_end=tomorrow.replace(hour=11), meeting_location="Teams"),
        Email("demo-6", "זימון: פגישת היכרות ספק", "שירה", "shira@example.org", "אני", "", d(3), "",
              is_meeting_request=True, meeting_kind="request",
              meeting_start=tomorrow.replace(hour=14), meeting_end=tomorrow.replace(hour=15), meeting_location="חדר 3"),
        Email("demo-7", "התראה: סיסמה תפוג בעוד 7 ימים", "IT", "no-reply@example.org", "אני", "", d(30),
              "הסיסמה שלך תפוג בעוד 7 ימים. יש להחליף אותה בפורטל."),
    ]


class DemoBackend:
    def __init__(self):
        now = datetime.now()
        self.emails = _sample_emails(now)
        tomorrow = (now + timedelta(days=1)).replace(minute=0, second=0, microsecond=0)
        # Existing calendar: a busy slot that collides with demo-6
        self.calendar = [(tomorrow.replace(hour=14, minute=30), tomorrow.replace(hour=15, minute=30), "ישיבת הנהלה")]
        self.actions: list[str] = []

    def list_inbox(self):
        return list(self.emails)

    def sent_samples(self, n):
        return []

    def create_reply_draft(self, email_id, text, reply_all, signature):
        self.actions.append(f"draft:{email_id}")

    def add_category(self, email_id, category):
        self.actions.append(f"category:{email_id}:{category}")

    def find_conflicts(self, email):
        hits = [f"{s:%H:%M}-{e:%H:%M} {t}" for s, e, t in self.calendar
                if s < email.meeting_end and e > email.meeting_start]
        return True, hits

    def accept_meeting_silently(self, email_id):
        self.actions.append(f"accept:{email_id}")

    def meeting_already_answered(self, email_id):
        return False
