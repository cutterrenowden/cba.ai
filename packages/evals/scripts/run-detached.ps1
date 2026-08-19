<#
.SYNOPSIS
  Launch `pnpm --filter @cba/evals run benchmark:run` DETACHED from every
  shell, with ALL of its output redirected to a file.

.DESCRIPTION
  WHY THIS EXISTS — the experiment-4 attempt-3 incident (2026-08-13):

  The runner was started from a BACKGROUND shell with PIPED stdout. This
  session environment kills backgrounded shells on a timescale of minutes.
  The shell died, the pipe lost its only reader, and when the pipeline
  printed its long end-of-run report the write blocked forever on the full,
  readerless pipe — BEFORE the independent evaluation was attached to the
  record. The paid implementation session had already completed cleanly and
  the evaluator had already run; the measurement was lost to the launch
  method alone (an honest salvage record resulted). node-host.ts has since
  been repaired (completion keys on child EXIT + a stream grace period;
  timeouts kill the process tree), but the runner PROCESS'S OWN stdout must
  still never be a pipe held by a mortal shell.

  Two properties fix that, and this script provides both:

  1. FILE, NOT PIPE. The runner's stdout+stderr go straight to a log file
     (`> log 2>&1` performed by cmd.exe). A file write cannot block on a
     dead reader; the report section that wedged in the incident
     ("predicted against actual") lands in the file no matter who died.

  2. NOT A CHILD OF THE FRAGILE SHELL. The process is created via WMI
     (Win32_Process.Create), so its parent is the WMI provider host —
     not this script, not your shell. Killing the launching shell, even
     with `taskkill /F /T` (tree kill), cannot reach the runner.
     Verified 2026-08-13: launcher shell tree-killed ~1s into a dry run;
     the runner completed and its log was byte-identical to a foreground
     run's output.

  ENVIRONMENT CAVEAT (deliberate): a WMI-created process inherits the
  DEFAULT user environment, NOT your shell's exports. That is what makes it
  immune to the shell — and it means `RUN_PAID_BENCHMARKS=true` exported in
  your shell WILL NOT reach the runner. For a live round you must pass it
  explicitly via -SetEnv. Credentials still arrive via the repo-root
  .env.benchmark.local file, which the runner reads itself; -SetEnv may not
  carry credentials and must never carry them.

  This script never sets RUN_PAID_BENCHMARKS on its own: a plain invocation
  is a DRY RUN, exactly like the runner itself. Live runs additionally need
  all four cost ceilings and --confirm typed into the runner args, which
  this script passes through verbatim and does not invent.

.EXAMPLE
  # Dry run (free, spawns no agent), detached, log to a file:
  powershell -NoProfile -ExecutionPolicy Bypass -File packages/evals/scripts/run-detached.ps1 `
    -LogPath C:\Users\fenlei\AppData\Local\Temp\bench-r1-dryrun.log `
    "--run=express--express-utils-test-expansion--r1" `
    "--checkout-source=C:/Users/fenlei/Downloads/cba/express-checkout" `
    "--install-command=npm install --no-audit --no-fund"

.EXAMPLE
  # Live round (requires an open owner grant; the runner still enforces the
  # cost guard, the run-count authorization and the confirmation):
  powershell -NoProfile -ExecutionPolicy Bypass -File packages/evals/scripts/run-detached.ps1 `
    -LogPath C:\path\to\bench-r1-live.log `
    -SetEnv "RUN_PAID_BENCHMARKS=true" `
    "--run=<runId>" "--live" "--confirm=<runId>" "--billing=api_credits" `
    "--max-implementation-cost-usd=10" "--max-evaluator-cost-usd=6" `
    "--max-combined-cost-usd=20" "--max-live-runs=1" `
    "--checkout-source=..." "--install-command=npm install --no-audit --no-fund"

  Then: tail the log to follow it, and `Get-Process -Id <printed PID>` to
  see whether it is still running. This script returns immediately.
#>
param(
  # Absolute path for the runner's combined stdout+stderr. The parent
  # directory is created if missing. Absolute, because the detached process
  # does not share this shell's working directory.
  [Parameter(Mandatory = $true)] [string] $LogPath,

  # Optional file to write the detached process id into, for orchestration.
  [string] $PidFile,

  # Semicolon-separated NAME=VALUE pairs set inside the detached process,
  # e.g. -SetEnv "RUN_PAID_BENCHMARKS=true". Empty by default: nothing here
  # ever defaults toward a paid run. Values must be simple (no spaces,
  # quotes, or cmd metacharacters) — this is for flags, not for secrets.
  [string] $SetEnv = "",

  # Everything else is passed verbatim to `benchmark:run --`. Quote any
  # argument containing spaces (e.g. "--install-command=npm install ...").
  [Parameter(ValueFromRemainingArguments = $true)] [string[]] $RunnerArgs
)

$ErrorActionPreference = "Stop"

if (-not $RunnerArgs -or $RunnerArgs.Count -eq 0) {
  throw "no runner arguments given; at least --run=<runId> is required (dry run by default)"
}
if (-not [System.IO.Path]::IsPathRooted($LogPath)) {
  throw "-LogPath must be absolute: the detached process has its own working directory, and a relative log path would land somewhere you are not looking"
}

# The repo root is fixed by this script's location: packages/evals/scripts.
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
if (-not (Test-Path (Join-Path $repoRoot "pnpm-workspace.yaml"))) {
  throw "expected the workspace root at $repoRoot (pnpm-workspace.yaml not found)"
}

$pnpmCmd = (Get-Command pnpm.cmd -ErrorAction SilentlyContinue).Source
if (-not $pnpmCmd) { throw "pnpm.cmd not found on PATH" }

$logDir = Split-Path -Parent $LogPath
if ($logDir -and -not (Test-Path $logDir)) { New-Item -ItemType Directory -Force $logDir | Out-Null }

# The assembled line is parsed by cmd.exe. Keep the quoting rules simple by
# refusing what cannot be passed safely, rather than escaping cleverly:
# a rejected launch costs a retyped argument; a mangled one costs a round.
function Quote-ForCmd([string] $arg) {
  if ($arg -match '["%^]') {
    throw "runner argument contains a character this launcher refuses to escape for cmd.exe (`" % ^): $arg"
  }
  if ($arg -match '[\s&|<>()]') { return '"' + $arg + '"' }
  return $arg
}

$envPrefix = ""
if ($SetEnv -ne "") {
  foreach ($pair in $SetEnv.Split(";")) {
    if ($pair -notmatch '^[A-Za-z_][A-Za-z0-9_]*=[^\s"&|<>^%()]+$') {
      throw "-SetEnv entry must be NAME=simple-value (no spaces, quotes or cmd metacharacters): $pair"
    }
    # No space before &&, or the trailing space becomes part of the value.
    $envPrefix += "set $pair&& "
  }
}

$quotedLog = if ($LogPath -match '\s') { '"' + $LogPath + '"' } else { $LogPath }
$quotedArgs = ($RunnerArgs | ForEach-Object { Quote-ForCmd $_ }) -join " "

# cmd.exe performs the redirection: `> file 2>&1` gives the runner a real
# file handle for stdout and stderr — the whole point.
$commandLine = "cmd.exe /d /c ${envPrefix}cd /d $repoRoot && $pnpmCmd --filter @cba/evals run benchmark:run -- $quotedArgs > $quotedLog 2>&1"

Write-Output "assembled command line (review it, as you would the runner's printed argv):"
Write-Output "  $commandLine"

# Win32_Process.Create parents the new process to the WMI provider host, so
# no death of this shell — or of anything that launched it — can reach the
# runner. Start-Process would leave it a child of this process; `start /b`
# would leave it sharing this console. Neither survives a tree kill.
#
# ShowWindow = 0 (SW_HIDE): without it, the created cmd.exe opens a
# VISIBLE, blank console window on the interactive desktop (all output is
# redirected to the log file, so the window shows nothing). The r2-valid-b
# incident (2026-08-15T00:26:32Z): that window's console received a
# close/Ctrl+C event ~24 minutes into setup and the runner died with
# 0xC000013A (STATUS_CONTROL_C_EXIT) before spawning any agent. Hiding
# the window keeps the console (the toolchain needs its std handles: with
# DETACHED_PROCESS — no console at all — the pipeline dies instantly and
# writes a 0-byte log; CREATE_NO_WINDOW is rejected by WMI, Create
# ReturnValue=21) while removing everything the desktop can reach: an
# invisible window cannot be clicked shut, focused, or sent Ctrl+C from
# the keyboard.
$startup = New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{
  ShowWindow = [uint16]0
}
$result = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
  CommandLine              = $commandLine
  CurrentDirectory         = $repoRoot
  ProcessStartupInformation = $startup
}
if ($result.ReturnValue -ne 0) {
  throw "Win32_Process.Create failed with ReturnValue=$($result.ReturnValue)"
}

if ($PidFile) { Set-Content -Path $PidFile -Value $result.ProcessId -Encoding Ascii }

Write-Output "detached PID: $($result.ProcessId)"
Write-Output "log: $LogPath"
Write-Output "this launcher is now irrelevant to the run; killing it, or the shell that ran it, changes nothing."
