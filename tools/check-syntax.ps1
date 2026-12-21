param($Dir)
$bad = 0
Get-ChildItem $Dir -Filter *.ps1 | ForEach-Object { $e = $null; [void][Management.Automation.Language.Parser]::ParseFile($_.FullName, [ref]$null, [ref]$e); if ($e) { $bad++; "$($_.Name): $($e[0].Message) @ $($e[0].Extent.StartLineNumber)" } }
"bledow skladni: $bad"
