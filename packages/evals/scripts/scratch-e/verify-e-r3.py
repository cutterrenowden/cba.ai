# Agent E — round-3 audit probes. Read-only. Run from packages/evals:
#   python scripts/scratch-e/verify-e-r3.py
import json, math
from pathlib import Path

HERE = Path(__file__).resolve().parent
EVALS = HERE.parent.parent
v1 = json.loads((EVALS / "results" / "calibration" / "corpus-v1.json").read_text())
v2 = json.loads((EVALS / "results" / "calibration" / "corpus-v2.json").read_text())

def med(xs):
    s = sorted(xs); n = len(s)
    return s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2

print("=" * 78)
print("[1] corpus v1 -> v2 diff audit")
print("=" * 78)
v1by = {o["runId"]: o for o in v1["observations"]}
changed_fields = set()
for o in v2["observations"]:
    old = v1by[o["runId"]]
    for k, val in o.items():
        if k not in old or old[k] != val:
            changed_fields.add(k)
    ident = o["uncachedInputTokens"] + o["cacheCreationTokens"] + o["cacheReadTokens"] + o["outputTokens"]
    assert ident == o["implementationTotalTokens"], o["runId"]
    if "outputTokensStreamedSum" in o:
        assert o["outputTokensStreamedSum"] == old["outputTokens"], o["runId"]
    assert o["confirmatoryEligible"] == old["confirmatoryEligible"]
    assert o["forecast"] == old["forecast"]
print("fields changed v1->v2:", sorted(changed_fields))
print("identity exact 14/14; streamed sum preserved == v1 outputTokens; eligibility+forecast unchanged")

print()
print("=" * 78)
print("[2] D's division rebuttal: implied loops from frozen forecasts")
print("=" * 78)
def mapped(loc, pkgs, mono):
    dec = math.log10(loc / 60000)
    if pkgs and pkgs > 1:
        st = 1 + 0.25 * min(1, math.log10(pkgs) / math.log10(20))
    elif mono:
        st = 1.125
    else:
        st = 1
    return min(max((50000 + 20000 * dec) * st, 15000), 200000)
seen = set()
for o in v2["observations"]:
    if o["taskId"] in seen: continue
    seen.add(o["taskId"])
    ctx = mapped(o["repositoryLinesOfCode"], o["repositoryPackages"], o["monorepo"])
    per_loop = ctx * 1.12 + (6000 + 10000 + 2500) * 1.456
    loops = o["forecast"]["totalTokens"]["expected"] / per_loop
    fh = o["forecast"]["agentHours"]["expected"]
    print(f"  {o['taskId']:42s} loops={loops:7.3f} loops/h={loops/fh:.3f} reqImplied={loops*1.456:5.1f} fTok/req={o['forecast']['totalTokens']['expected']/(loops*1.456):7.0f}")
print("  => if loops are exactly 32/32/64/32 and loops/h = 8.00 everywhere, the frozen")
print("     forecasts used the MEDIUM band (8/h) for all groups incl. corpus-labeled 'simple';")
print("     E's round-1 '58.2-93.2' applied the simple band and was wrong. D's 47-93 stands.")

print()
print("=" * 78)
print("[3] C6l vs C0-null: LOGO agent-hours, per-fold decomposition (eligible 12)")
print("=" * 78)
el = [o for o in v2["observations"] if o["confirmatoryEligible"]]
groups = sorted(set(o["taskId"] for o in el))
def group_params(train):
    byg = {}
    for o in train: byg.setdefault(o["taskId"], []).append(o)
    gp = {}
    for t, runs in byg.items():
        gp[t] = dict(
            nMed=med([o["implementerApiRequests"] for o in runs]),
            wMed=med([o["outputTokens"] / o["implementerApiRequests"] for o in runs]),
            tprMed=med([o["implementationTotalTokens"] / o["implementerApiRequests"] for o in runs]),
        )
    fb = dict(nMed=med([p["nMed"] for p in gp.values()]),
              wMed=med([p["wMed"] for p in gp.values()]),
              tprMed=med([p["tprMed"] for p in gp.values()]))
    return gp, fb
def latfit(train):
    sNN = sNO = sOO = sNY = sOY = 0
    for o in train:
        N = o["implementerApiRequests"]; O = o["outputTokens"]; Y = o["apiDurationHours"] * 3600
        sNN += N * N; sNO += N * O; sOO += O * O; sNY += N * Y; sOY += O * Y
    det = sNN * sOO - sNO * sNO
    a = (sNY * sOO - sOY * sNO) / det
    b = (sOY * sNN - sNY * sNO) / det
    ov = med([o["activeAgentHours"] / o["apiDurationHours"] for o in train])
    return a, b, ov
wins = {"C6l": 0, "C0": 0}
allc6, allc0 = [], []
for t in groups:
    train = [o for o in el if o["taskId"] != t]
    test = [o for o in el if o["taskId"] == t]
    gp, fb = group_params(train)
    a, b, ov = latfit(train)
    gmH = math.exp(sum(math.log(o["activeAgentHours"]) for o in train) / len(train))
    predC6 = ov * (a * fb["nMed"] + b * fb["wMed"] * fb["nMed"]) / 3600
    e6 = [abs(math.log(predC6 / o["activeAgentHours"])) for o in test]
    e0 = [abs(math.log(gmH / o["activeAgentHours"])) for o in test]
    allc6 += e6; allc0 += e0
    w = "C6l" if med(e6) < med(e0) else "C0"
    wins[w] += 1
    print(f"  hold out {t:42s} n={len(test)} C6l pred={predC6:.4f}h null={gmH:.4f}h | med|lnErr| C6l={med(e6):.3f} C0={med(e0):.3f} -> {w} wins")
print(f"  overall med|lnErr|: C6l={med(allc6):.3f} (C doc: 0.388) C0={med(allc0):.3f} (C doc: 0.598)")
print(f"  fold wins: {wins}  => effective n = 4 folds; sign test 4 folds cannot reach p<0.05")
print(f"  runs in winning-fold(s): globtoregexp carries 5/12 of the runs in the median")

print()
print("=" * 78)
print("[4] latency-law parameter sensitivity across subsets")
print("=" * 78)
allr = v2["observations"]
for label, sub in [("all-14", allr), ("eligible-12", el)] + [
    (f"LOGO train w/o {t.split('-')[1]}", [o for o in el if o["taskId"] != t]) for t in groups
]:
    a, b, ov = latfit(sub)
    print(f"  {label:34s} a={a:5.2f} s/req  gen={1/b:6.0f} tok/s  overhead={ov:.3f}")

print()
print("=" * 78)
print("[5] C6 algebra: floor cancels -> C6 tokens == N_med x (tokens/request)_med")
print("=" * 78)
gp, fb = group_params(el)
for t in groups:
    runs = [o for o in el if o["taskId"] == t]
    inpN = med([ (o["uncachedInputTokens"]+o["cacheCreationTokens"]+o["cacheReadTokens"]) / o["implementerApiRequests"] for o in runs])
    wN = med([o["outputTokens"] / o["implementerApiRequests"] for o in runs])
    g = inpN - 39600
    lhs = gp[t]["nMed"] * (39600 + g) + gp[t]["nMed"] * wN
    rhs = gp[t]["nMed"] * (inpN + wN)
    print(f"  {t:42s} N_med x (C0+G+w) = {lhs:9.0f} == N_med x tok/req = {rhs:9.0f} (C0 cancels identically)")

print()
print("=" * 78)
print("[6] forecast-mode aR4: which group drives the 0.195? (eligible)")
print("=" * 78)
errs = []
for t in groups:
    train = [o for o in el if o["taskId"] != t]
    test = [o for o in el if o["taskId"] == t]
    gp2, fb2 = group_params(train)
    for o in test:
        pred = fb2["nMed"] * fb2["tprMed"]
        errs.append((abs(math.log(pred / o["implementationTotalTokens"])), t))
errs.sort()
print(f"  med over 12 = {med([e for e,_ in errs]):.3f}; per-group med:", {t: round(med([e for e, g in errs if g == t]), 3) for t in groups})
