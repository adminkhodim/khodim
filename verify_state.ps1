$target = if (Test-Path 'app.html') { 'app.html' } else { 'legacy/app.html' }
$lines = Get-Content $target
Write-Output "Total lines: $($lines.Count)"

# Check if checklist comment exists
$hasChecklist = $false
foreach ($l in $lines) {
    if ($l -match 'ACTIVATION CHECKLIST') {
        $hasChecklist = $true
        break
    }
}
Write-Output "Has ACTIVATION CHECKLIST: $hasChecklist"

# Check first 5 lines
Write-Output ""
Write-Output "First 5 lines:"
for ($i = 0; $i -lt 5; $i++) {
    Write-Output ("  {0}: {1}" -f ($i+1), $lines[$i])
}

# Check last 5 lines
Write-Output ""
Write-Output "Last 5 lines:"
for ($i = $lines.Count - 5; $i -lt $lines.Count; $i++) {
    Write-Output ("  {0}: {1}" -f ($i+1), $lines[$i])
}

# Verify structural fixes still intact
$mainOpen = 0; $mainClose = 0
$toastDup = 0
$manajemenPeran = $false
foreach ($l in $lines) {
    if ($l -match '<main\b') { $mainOpen++ }
    if ($l -match '</main>') { $mainClose++ }
    if ($l -match 'id="toast-container"') { $toastDup++ }
    if ($l -match "manajemenPeranContent\.style\.display = 'none'") { $manajemenPeran = $true }
}
Write-Output ""
Write-Output "=== Structural Verification ==="
Write-Output "<main> tags: $mainOpen open, $mainClose close (should be 1/1)"
Write-Output "toast-container count: $toastDup (should be 1)"
Write-Output "manajemenPeranContent in hide: $manajemenPeran (should be True)"
