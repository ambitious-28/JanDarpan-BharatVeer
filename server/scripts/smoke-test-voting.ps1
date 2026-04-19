$ErrorActionPreference = 'Stop'

function Assert-True {
  param(
    [bool]$Condition,
    [string]$Message
  )
  if (-not $Condition) {
    throw "ASSERTION FAILED: $Message"
  }
}

function Invoke-ApiJson {
  param(
    [string]$Method,
    [string]$Url,
    [object]$Body = $null,
    $Session = $null
  )

  $params = @{
    Method      = $Method
    Uri         = $Url
    ContentType = 'application/json'
  }

  if ($null -ne $Session) {
    $params.WebSession = $Session
  }

  if ($null -ne $Body) {
    $params.Body = ($Body | ConvertTo-Json -Depth 10 -Compress)
  }

  try {
    return Invoke-RestMethod @params
  } catch {
    if ($_.Exception.Response -and $_.Exception.Response.GetResponseStream) {
      $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
      $bodyText = $reader.ReadToEnd()
      throw "HTTP ERROR [$Method $Url]: $bodyText"
    }
    throw
  }
}

$apiPort = if ($env:API_PORT) { $env:API_PORT } else { '3902' }
$base = "http://localhost:$apiPort"

$adminSession = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$moderatorSession = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$voterSession = New-Object Microsoft.PowerShell.Commands.WebRequestSession

$proc = $null
$pollId = $null
$applicationId = $null
$moderatorEmail = "mod-$([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())@example.gov.in"
$receiptAfterCast = $null
$receiptAfterChange = $null

try {
  Write-Host "[1/12] Starting API server on port $apiPort ..."
  $previousApiPort = $env:API_PORT
  $env:API_PORT = $apiPort
  $proc = Start-Process -FilePath node -ArgumentList 'server/api-server.js' -PassThru -NoNewWindow

  $healthy = $false
  for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Milliseconds 500
    try {
      $health = Invoke-RestMethod -Method Get -Uri "$base/health"
      if ($health.status -eq 'healthy') {
        $healthy = $true
        break
      }
    } catch {}
  }
  Assert-True $healthy "API did not become healthy in time"
  Write-Host "  PASS: API health check"

  Write-Host "[2/12] Admin login ..."
  $adminLogin = Invoke-ApiJson -Method 'POST' -Url "$base/api/admin/login" -Body @{
    email = 'admin@example.gov.in'
    password = 'Admin@12345'
  } -Session $adminSession
  Assert-True ($adminLogin.ok -eq $true) "Admin login failed"
  Write-Host "  PASS: Admin authenticated"

  Write-Host "[3/12] Moderator application submit ..."
  $applyResp = Invoke-ApiJson -Method 'POST' -Url "$base/api/moderator/apply" -Body @{
    email = $moderatorEmail
    full_name = 'Smoke Test Moderator'
    designation = 'Deputy Secretary'
    ministry = 'Civic Ops'
    notes = 'Automated smoke test application'
  }
  Assert-True ($applyResp.ok -eq $true) "Moderator application failed"
  $applicationId = $applyResp.data.applicationId
  Assert-True ([string]::IsNullOrWhiteSpace($applicationId) -eq $false) "Application ID missing"
  Write-Host "  PASS: Application created ($applicationId)"

  Write-Host "[4/12] Admin approves application ..."
  $approveResp = Invoke-ApiJson -Method 'POST' -Url "$base/api/admin/applications/$applicationId/approve" -Session $adminSession
  Assert-True ($approveResp.ok -eq $true) "Application approval failed"
  $inviteLink = $approveResp.data.inviteLink
  Assert-True ([string]::IsNullOrWhiteSpace($inviteLink) -eq $false) "Invite link missing"
  $tokenEncoded = ($inviteLink -split 'token=')[1]
  $inviteToken = [System.Uri]::UnescapeDataString($tokenEncoded)
  Assert-True ([string]::IsNullOrWhiteSpace($inviteToken) -eq $false) "Invite token parse failed"
  Write-Host "  PASS: Application approved + invite token parsed"

  Write-Host "[5/12] Moderator accepts invite ..."
  $acceptResp = Invoke-ApiJson -Method 'POST' -Url "$base/api/moderator/accept-invite" -Body @{
    inviteToken = $inviteToken
    password = 'Mod@123456'
    full_name = 'Smoke Test Moderator'
    designation = 'Deputy Secretary'
    ministry = 'Civic Ops'
  } -Session $moderatorSession
  Assert-True ($acceptResp.ok -eq $true) "Accept invite failed"
  [void](Invoke-ApiJson -Method 'POST' -Url "$base/api/moderator/logout" -Session $moderatorSession)
  $modLoginResp = Invoke-ApiJson -Method 'POST' -Url "$base/api/moderator/login" -Body @{
    email = $moderatorEmail
    password = 'Mod@123456'
  } -Session $moderatorSession
  Assert-True ($modLoginResp.ok -eq $true) "Moderator login failed after invite acceptance"
  Write-Host "  PASS: Moderator activated"

  Write-Host "[6/12] Moderator creates poll ..."
  $startsAt = (Get-Date).AddMinutes(-1).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
  $endsAt = (Get-Date).AddHours(1).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
  $createPollResp = Invoke-ApiJson -Method 'POST' -Url "$base/api/moderator/polls" -Body @{
    title = 'Smoke Test Poll - Service Priorities'
    description = 'Automated smoke test for cast/change vote flow'
    question_type = 'single_mcq'
    options = @(
      @{ id = 'opt_1'; text = 'Water infrastructure' }
      @{ id = 'opt_2'; text = 'Electricity reliability' }
      @{ id = 'opt_3'; text = 'Safety and policing' }
    )
    scope_type = 'all_delhi'
    results_visibility = 'after_vote'
    starts_at = $startsAt
    ends_at = $endsAt
  } -Session $moderatorSession
  Assert-True ($createPollResp.ok -eq $true) "Create poll failed"
  $pollId = $createPollResp.data.id
  Assert-True ([string]::IsNullOrWhiteSpace($pollId) -eq $false) "Created poll ID missing"
  Write-Host "  PASS: Poll created ($pollId)"

  Write-Host "[7/12] Voter OTP request + verify ..."
  $aadhaar = '033223646986'
  $otpReq = Invoke-ApiJson -Method 'POST' -Url "$base/api/voting/auth/request-otp" -Body @{ aadhaar = $aadhaar }
  Assert-True ($otpReq.ok -eq $true) "OTP request failed"
  $otpCode = $otpReq.data.demoOtp
  Assert-True ([string]::IsNullOrWhiteSpace($otpCode) -eq $false) "Demo OTP missing (expected in demo mode)"

  $otpVerify = Invoke-ApiJson -Method 'POST' -Url "$base/api/voting/auth/verify-otp" -Body @{
    aadhaar = $aadhaar
    otp = $otpCode
  } -Session $voterSession
  Assert-True ($otpVerify.ok -eq $true) "OTP verify failed"
  Assert-True ($otpVerify.data.needsProfile -eq $false) "Seeded voter unexpectedly required profile completion"
  Write-Host "  PASS: Voter authenticated via OTP"

  Write-Host "[8/12] Voter casts vote ..."
  $castResp = Invoke-ApiJson -Method 'POST' -Url "$base/api/voting/polls/$pollId/vote" -Body @{
    choice = @{ selected = 'opt_1' }
  } -Session $voterSession
  Assert-True ($castResp.ok -eq $true) "Cast vote failed"
  $receiptAfterCast = $castResp.data.receiptHash
  Assert-True ([string]::IsNullOrWhiteSpace($receiptAfterCast) -eq $false) "Cast receipt hash missing"
  Write-Host "  PASS: Vote cast"

  Write-Host "[9/12] Voter changes vote ..."
  $changeResp = Invoke-ApiJson -Method 'PUT' -Url "$base/api/voting/polls/$pollId/vote" -Body @{
    choice = @{ selected = 'opt_2' }
  } -Session $voterSession
  Assert-True ($changeResp.ok -eq $true) "Change vote failed"
  $receiptAfterChange = $changeResp.data.receiptHash
  Assert-True ([string]::IsNullOrWhiteSpace($receiptAfterChange) -eq $false) "Changed receipt hash missing"
  Assert-True ($receiptAfterChange -ne $receiptAfterCast) "Receipt hash did not change after vote update"
  Write-Host "  PASS: Vote changed"

  Write-Host "[10/12] Receipt verification + My Votes ..."
  $receiptVerify = Invoke-ApiJson -Method 'GET' -Url "$base/api/voting/receipts/$receiptAfterChange/verify"
  Assert-True ($receiptVerify.ok -eq $true) "Receipt verify endpoint failed"
  Assert-True ($receiptVerify.data.valid -eq $true) "Receipt reported invalid"

  $myVotes = Invoke-ApiJson -Method 'GET' -Url "$base/api/voting/me/votes" -Session $voterSession
  Assert-True ($myVotes.ok -eq $true) "My votes endpoint failed"
  $detailAfterVote = Invoke-ApiJson -Method 'GET' -Url "$base/api/voting/polls/$pollId" -Session $voterSession
  Assert-True ($detailAfterVote.ok -eq $true) "Poll detail endpoint failed after voting"
  Assert-True ($null -ne $detailAfterVote.data.myVote) "Poll detail did not return myVote after cast/change flow"
  Write-Host "  PASS: Receipt + vote history verified"

  Write-Host "[11/12] Moderator edit lock after votes ..."
  $editBlocked = $false
  try {
    $editAttempt = Invoke-ApiJson -Method 'PUT' -Url "$base/api/moderator/polls/$pollId" -Body @{
      title = 'Should fail after votes'
    } -Session $moderatorSession
    if ($editAttempt.ok -eq $true) {
      $editBlocked = $false
    }
  } catch {
    $editBlocked = $true
  }
  Assert-True $editBlocked "Poll edit was not blocked after votes existed"
  Write-Host "  PASS: Edit lock enforced when votes exist"

  Write-Host "[12/12] Admin removes poll + final checks ..."
  $removeResp = Invoke-ApiJson -Method 'DELETE' -Url "$base/api/admin/polls/$pollId" -Body @{
    reason = 'Smoke test cleanup'
  } -Session $adminSession
  Assert-True ($removeResp.ok -eq $true) "Admin remove poll failed"

  $pollsResp = Invoke-ApiJson -Method 'GET' -Url "$base/api/admin/polls" -Session $adminSession
  Assert-True ($pollsResp.ok -eq $true) "Admin list polls failed"
  $removedPoll = $pollsResp.data | Where-Object { $_.id -eq $pollId } | Select-Object -First 1
  Assert-True ($null -ne $removedPoll) "Removed poll not visible in admin poll list"
  Assert-True ($removedPoll.status -eq 'removed') "Poll status is not 'removed' after admin deletion"
  Write-Host "  PASS: Admin removal verified"

  Write-Host ""
  Write-Host "ALL SMOKE TESTS PASSED"
  Write-Host "  Moderator email: $moderatorEmail"
  Write-Host "  Application ID:  $applicationId"
  Write-Host "  Poll ID:         $pollId"
  Write-Host "  Cast receipt:    $receiptAfterCast"
  Write-Host "  Change receipt:  $receiptAfterChange"
}
finally {
  if ($proc -and -not $proc.HasExited) {
    Stop-Process -Id $proc.Id -Force
  }
  if ($previousApiPort) {
    $env:API_PORT = $previousApiPort
  } else {
    Remove-Item Env:API_PORT -ErrorAction SilentlyContinue
  }
}
