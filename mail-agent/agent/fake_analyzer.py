"""Stand-in analyzer for --demo without an API key (canned answers)."""
from .models import Analysis, ActionItem


class FakeAnalyzer:
    def analyze(self, email, today):
        if "תקציב" in email.subject:
            return Analysis("דחוף", "גבוהה", "דנה מבקשת אישור לתקציב Q1 עד יום חמישי; שני סעיפים דורשים החלטה.",
                            True, False,
                            "היי דנה,\nתודה, עברתי על הטבלה.\nמאשר את הרחבת הרישיונות. לגבי ההדרכה החיצונית - [מאשר/צריך עוד פרטים].\nאעדכן עד יום חמישי.",
                            "היי דנה,\nקיבלתי, אעבור על זה ואחזור אלייך עד יום חמישי בבוקר.",
                            [ActionItem("לאשר תקציב Q1 מול דנה", "יום חמישי")], "בקשת אישור עם דדליין")
        if "הרשאות" in email.subject:
            return Analysis("לטיפול", "בינונית", "מיכל צריכה הרשאה למערכת הדיווח.", True, False,
                            "היי מיכל,\nאני פותח לך הרשאה היום ואעדכן כשזה מוכן.",
                            "היי מיכל,\nצריך לפתוח קריאה מול [שם הגורם]. אם תרצי, אני יכול לפתוח אותה עבורך.",
                            [ActionItem("לפתוח הרשאה למערכת הדיווח למיכל", "")], "בקשה ישירה")
        if "סיכום" in email.subject:
            return Analysis("לידיעה", "בינונית", "סיכום ישיבת צוות; יש משימה עבורך: עדכון סטטוס למנהלת.",
                            False, False, "", "", [ActionItem("לשלוח עדכון סטטוס למנהלת", "יום ראשון")],
                            "בהעתק, אבל יש משימה")
        return Analysis("לא רלוונטי", "נמוכה", email.subject, False, False, "", "", [], "")
