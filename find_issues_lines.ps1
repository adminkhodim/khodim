$target = if (Test-Path 'app.html') { 'app.html' } else { 'legacy/app.html' }
$lines = Get-Content $target

Write-Output "=== Structural Issues Line Numbers ==="

# toast-container
for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match 'id="toast-container"') {
        Write-Output ("toast-container at line {0}: {1}" -f ($i+1), $lines[$i].Trim())
    }
}

# main
for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match '</main>') {
        Write-Output ("</main> at line {0}: {1}" -f ($i+1), $lines[$i].Trim())
    }
}

# role matrix
for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match 'role-matrix-content') {
        Write-Output ("role-matrix-content at line {0}: {1}" -f ($i+1), $lines[$i].Trim())
    }
}

# renderContent vars
for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match 'submenuGridContent') {
        Write-Output ("submenuGridContent at line {0}: {1}" -f ($i+1), $lines[$i].Trim())
    }
}

# ACTIVATION CHECKLIST check
$hasChecklist = $false
foreach ($l in $lines) {
    if ($l -match 'ACTIVATION CHECKLIST') {
        $hasChecklist = $true
        break
    }
}
Write-Output "Has ACTIVATION CHECKLIST: $hasChecklist"
