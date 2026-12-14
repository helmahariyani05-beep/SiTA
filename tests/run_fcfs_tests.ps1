# =====================================================================
# SiTA - Orkestrasi pengujian FCFS, regresi, dan race condition.
# Menggunakan database uji terpisah; TIDAK menyentuh database `sita`.
# =====================================================================
$ErrorActionPreference = 'Stop'

$root    = 'C:\xampp\htdocs\SiTA'
$php     = 'C:\xampp\php\php.exe'
$mysql   = 'C:\xampp\mysql\bin\mysql.exe'
$testDb  = 'sita_fcfs_test'
$tmp     = 'C:\Users\14S-DQ2622TU\AppData\Local\Temp\opencode\sita_fcfs'
$env:SITA_DB_NAME = $testDb

New-Item -ItemType Directory -Force -Path $tmp | Out-Null

function Reset-TestDb {
    & $mysql -u root -e "DROP DATABASE IF EXISTS ``$testDb``;"
    if ($LASTEXITCODE -ne 0) { throw 'Gagal drop database uji' }

    foreach ($name in 'schema', 'seed') {
        $sql = Get-Content -Raw "$root\database\$name.sql"
        $sql = $sql.Replace('`sita`', '`' + $testDb + '`')
        $path = "$tmp\${name}_test.sql"
        [System.IO.File]::WriteAllText($path, $sql, [System.Text.UTF8Encoding]::new($false))
        & $mysql -u root --default-character-set=utf8mb4 -e "source $path"
        if ($LASTEXITCODE -ne 0) { throw "Gagal import $name.sql" }
    }
}

function Get-BudiPendingIds {
    $raw = & $mysql -u root -N -e "SELECT GROUP_CONCAT(id ORDER BY submitted_at ASC, id ASC) FROM $testDb.submissions WHERE lecturer_id = (SELECT id FROM $testDb.lecturers WHERE nidn = '0011018501') AND period_id = (SELECT id FROM $testDb.periods WHERE is_active = 1) AND status = 'PENDING';"
    return ($raw -join '').Trim()
}

function Invoke-Workers {
    param(
        [string[]]$SubmissionIds,
        [string]$Tag
    )

    $barrier = "$tmp\race_barrier_$Tag"
    Remove-Item $barrier -ErrorAction SilentlyContinue

    $procs = @()
    $outputs = @()

    for ($i = 0; $i -lt $SubmissionIds.Count; $i++) {
        $out = "$tmp\race_${Tag}_$i.out"
        Remove-Item $out -ErrorAction SilentlyContinue
        $procs += Start-Process -FilePath $php `
            -ArgumentList @("$root\tests\race_worker.php", $SubmissionIds[$i], $barrier) `
            -NoNewWindow -RedirectStandardOutput $out -PassThru
        $outputs += $out
    }

    Start-Sleep -Milliseconds 400
    New-Item -ItemType File -Path $barrier | Out-Null

    foreach ($proc in $procs) { $proc.WaitForExit() }

    $okCount = 0
    foreach ($out in $outputs) {
        $line = (Get-Content $out -Raw).Trim()
        Write-Host "worker: $line"
        if ($line -match '"ok":true') { $okCount++ }
    }

    return $okCount
}

$regressionExit = 1
$raceThreeExit = 1
$raceSameExit = 1
$okThree = 0
$okSame = 0

try {
    Write-Output ''
    Write-Output '############################################################'
    Write-Output '# 1. REGRESSION + FCFS TEST                                #'
    Write-Output '############################################################'
    Reset-TestDb
    & $php "$root\tests\fcfs_regression_test.php"
    $regressionExit = $LASTEXITCODE

    Write-Output ''
    Write-Output '############################################################'
    Write-Output '# 2. RACE CONDITION - 3 APPROVAL BERBEDA                   #'
    Write-Output '############################################################'
    Reset-TestDb
    $queue = Get-BudiPendingIds
    $ids = @($queue.Split(',') | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne '' })
    Write-Output "Antrean PENDING Budi (FCFS): $queue"
    $okThree = Invoke-Workers -SubmissionIds $ids -Tag 'three'
    Write-Output "Jumlah approval berhasil: $okThree (harus 1)"
    & $php "$root\tests\race_verify.php" three @ids
    $raceThreeExit = $LASTEXITCODE

    Write-Output ''
    Write-Output '############################################################'
    Write-Output '# 3. RACE CONDITION - 2 APPROVAL PENGAJUAN SAMA            #'
    Write-Output '############################################################'
    Reset-TestDb
    $queue = Get-BudiPendingIds
    $firstId = @($queue.Split(',') | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne '' })[0]
    Write-Output "Pengajuan target (paling awal): $firstId"
    $okSame = Invoke-Workers -SubmissionIds @($firstId, $firstId) -Tag 'same'
    Write-Output "Jumlah approval berhasil: $okSame (harus 1)"
    & $php "$root\tests\race_verify.php" same $firstId
    $raceSameExit = $LASTEXITCODE

    Write-Output ''
    Write-Output '############################################################'
    Write-Output '# RINGKASAN                                                #'
    Write-Output '############################################################'
    Write-Output "Regression + FCFS : $(if ($regressionExit -eq 0) {'PASS'} else {'FAIL'})"
    Write-Output "Race (3 berbeda)  : $(if ($raceThreeExit -eq 0 -and $okThree -eq 1) {'PASS'} else {'FAIL'})"
    Write-Output "Race (sama)       : $(if ($raceSameExit -eq 0 -and $okSame -eq 1) {'PASS'} else {'FAIL'})"

    if ($regressionExit -ne 0 -or $raceThreeExit -ne 0 -or $raceSameExit -ne 0 -or $okThree -ne 1 -or $okSame -ne 1) {
        exit 1
    }
} finally {
    & $mysql -u root -e "DROP DATABASE IF EXISTS ``$testDb``;" | Out-Null
}
