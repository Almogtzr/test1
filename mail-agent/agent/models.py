"""Data structures shared by every part of the agent.

The mail backend (Outlook COM / demo) converts its native objects into these
plain dataclasses, so the analysis and report code never touch COM objects.
"""
from __future__ import annotations

from dataclasses import dataclass, field, asdict
from datetime import datetime
from typing import Optional


# Categories the classifier may return (Hebrew, shown in the report and in Outlook).
CATEGORIES = [
    "דחוף",          # needs action today
    "לטיפול",        # needs action, not urgent
    "לידיעה",        # informational, nothing to do
    "זימון",         # meeting request (handled by rules, not by the model)
    "אוטומטי",       # newsletters, system notifications, no-reply
    "לא רלוונטי",    # not related to the user
]

PRIORITIES = ["גבוהה", "בינונית", "נמוכה"]


@dataclass
class Email:
    id: str                      # Outlook EntryID
    subject: str
    sender_name: str
    sender_email: str
    to: str
    cc: str
    received: datetime
    body: str
    unread: bool = False
    importance: int = 1          # 0 low, 1 normal, 2 high
    attachments: list[str] = field(default_factory=list)
    i_am_in: str = "to"          # "to" / "cc" / "bcc_or_list"
    # Meeting-request fields (only when is_meeting_request is True)
    is_meeting_request: bool = False
    meeting_start: Optional[datetime] = None
    meeting_end: Optional[datetime] = None
    meeting_location: str = ""
    meeting_kind: str = ""       # "request" / "cancel" / "update"


@dataclass
class ActionItem:
    task: str
    due: str = ""                # free text or YYYY-MM-DD, "" if none


@dataclass
class Analysis:
    category: str
    priority: str
    summary: str
    needs_reply: bool
    reply_all: bool
    reply_option_1: str
    reply_option_2: str
    action_items: list[ActionItem]
    why: str = ""
    source: str = "model"        # "model" / "rule"

    def to_dict(self) -> dict:
        return asdict(self)

    @staticmethod
    def from_dict(d: dict) -> "Analysis":
        d = dict(d)
        d["action_items"] = [ActionItem(**a) for a in d.get("action_items", [])]
        return Analysis(**d)


@dataclass
class MeetingResult:
    status: str                  # accepted / conflict / already_answered / cancelled / unknown / dry_run
    detail: str = ""
    conflicts: list[str] = field(default_factory=list)


@dataclass
class ProcessedEmail:
    email: Email
    analysis: Optional[Analysis] = None
    meeting: Optional[MeetingResult] = None
    draft_created: bool = False
    error: str = ""
