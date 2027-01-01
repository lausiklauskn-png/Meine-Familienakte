param([string]$Destination = '')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
$shell = New-Object -ComObject WScript.Shell
$titel = 'Familienakte-Datei speichern'
$end = [DateTime]::UtcNow.AddSeconds(30)
$found = $false
while ([DateTime]::UtcNow -lt $end) {
  if ($shell.AppActivate($titel)) { $found = $true; break }
  Start-Sleep -Milliseconds 100
}
if (!$found) { throw 'Der wirkliche native Speicherdialog erschien nicht' }
# Das Fenster steht da, bevor es Tasten annimmt (CI 01.01.2027: Tasten verloren, der Dialog blieb offen).
# Fertig ist erst, wenn er wirklich zu ist. Das Eintragen ersetzt immer den ganzen Namen, ein zweites Mal schadet nicht.
for ($i = 0; $i -lt 6; $i++) {
  Start-Sleep -Milliseconds 300
  if (!$shell.AppActivate($titel)) { exit 0 }
  if (!$Destination) { [System.Windows.Forms.SendKeys]::SendWait('{ESC}') }
  else {
    [System.Windows.Forms.Clipboard]::SetText($Destination)
    [System.Windows.Forms.SendKeys]::SendWait('%n')
    [System.Windows.Forms.SendKeys]::SendWait('^a')
    [System.Windows.Forms.SendKeys]::SendWait('^v')
    [System.Windows.Forms.SendKeys]::SendWait('{ENTER}')
  }
  $zu = [DateTime]::UtcNow.AddSeconds(4)
  while ([DateTime]::UtcNow -lt $zu) {
    Start-Sleep -Milliseconds 150
    if (!$shell.AppActivate($titel)) { exit 0 }
  }
}
throw 'Der native Speicherdialog nahm die Eingabe nicht an und blieb offen'
