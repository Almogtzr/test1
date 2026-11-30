# Creates a Windows scheduled task that runs the mail agent at 08:00 and 17:00,
# Sunday-Thursday, as the current user (Outlook needs your logged-in session).
# Run from PowerShell:  powershell -ExecutionPolicy Bypass -File scripts\install_schedule.ps1
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$bat  = Join-Path $root "scripts\run_agent.bat"
$days = @("Sunday","Monday","Tuesday","Wednesday","Thursday")

$action   = New-ScheduledTaskAction -Execute $bat -WorkingDirectory $root
$triggers = @(
  New-ScheduledTaskTrigger -Weekly -DaysOfWeek $days -At "08:00"
  New-ScheduledTaskTrigger -Weekly -DaysOfWeek $days -At "17:00"
)
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 1) -DontStopIfGoingOnBatteries
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive

Register-ScheduledTask -TaskName "MailAgent" -Action $action -Trigger $triggers `
  -Settings $settings -Principal $principal -Force | Out-Null
Write-Host "Scheduled task 'MailAgent' created: Sun-Thu at 08:00 and 17:00."
Write-Host "To remove:  Unregister-ScheduledTask -TaskName MailAgent -Confirm:`$false"
