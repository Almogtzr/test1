"""Run once on the work PC: checks that everything the agent needs is in place."""
import os
import platform
import sys

ok = True


def check(name, fn):
    global ok
    try:
        msg = fn()
        print(f"[V] {name}: {msg}")
    except Exception as e:
        ok = False
        print(f"[X] {name}: {e}")


def py():
    if sys.version_info < (3, 10):
        raise RuntimeError(f"צריך Python 3.10 ומעלה (מותקן {platform.python_version()})")
    return platform.python_version()


def outlook():
    import win32com.client
    ns = win32com.client.Dispatch("Outlook.Application").GetNamespace("MAPI")
    inbox = ns.GetDefaultFolder(6)
    servers = []
    for acc in ns.Accounts:
        try:
            servers.append(acc.ExchangeMailboxServerName or acc.SmtpAddress)
        except Exception:
            pass
    where = "Microsoft 365 (ענן)" if any("outlook.office" in (s or "").lower() for s in servers) else "Exchange / לא ידוע"
    return f"מחובר. בדואר נכנס {inbox.Items.Count} פריטים. שרת: {where}"


def api():
    if not os.environ.get("ANTHROPIC_API_KEY"):
        raise RuntimeError("משתנה הסביבה ANTHROPIC_API_KEY לא מוגדר (ראה README)")
    import anthropic
    r = anthropic.Anthropic().messages.create(
        model="claude-opus-5-5", max_tokens=200,
        messages=[{"role": "user", "content": "ענה במילה אחת: שלום"}])
    return "מחובר. תשובה: " + next(b.text for b in r.content if b.type == "text").strip()


check("Python", py)
check("Outlook דסקטופ", outlook)
check("Claude API", api)
print("\nהכול מוכן ✓" if ok else "\nיש דברים לתקן - ראה למעלה.")
