# Agent E — adversarial verification of round-1 claims (A/B/C/D).
# READ-ONLY on results. Run: python scripts/scratch-e/verify-e.py  (from packages/evals)
# Redirect stdout to a temp file; do not page.
import json, math, os
from pathlib import Path

HERE = Path(__file__).resolve().parent
EVALS = HERE.parent.parent
CORPUS = EVALS / "results" / "calibration" / "corpus-v1.json"
BENCH = EVALS / "results" / "benchmark"

corpus = json.loads(CORPUS.read_text())
obs = corpus["observations"]

def rawpath(o):
    rid = o["runId"]
    repo = o["repositoryId"]
    task = o["taskId"]
    return BENCH / repo / task / f"{rid}.json"

runs = []
for o in obs:
    raw = json.loads(rawpath(o).read_text())
    du = raw["execution"]["directUsage"]
    reqs = [r for r in du["requests"] if r["role"] == "implementer"]
    reqs.sort(key=lambda r: r["index"])
    assert len(reqs) == o["implementerApiRequests"], (o["runId"], len(reqs))
    ctx = [r["uncachedInputTokens"] + r["cacheCreationInputTokens"] + r["cacheReadInputTokens"] for r in reqs]
    runs.append({
        "id": o["runId"], "o": o,
        "repo": o["repositoryId"], "task": o["taskId"], "type": o["taskType"],
        "N": len(reqs), "ctx": ctx,
        "outRollup": du["totals"]["outputTokens"],
        "u": o["uncachedInputTokens"], "cc": o["cacheCreationTokens"], "cr": o["cacheReadTokens"],
        "outCorpus": o["outputTokens"],
        "tok": o["implementationTotalTokens"], "cost": o["implementationCostUsd"],
        "hrs": o["activeAgentHours"], "apiH": o["apiDurationHours"],
        "elig": o["confirmatoryEligible"],
    })

print("=" * 78)
print("[1] OUTPUT-TOKEN FIELD + IDENTITY CHECK (A section 0)")
print("=" * 78)
for r in runs:
    ident = r["tok"] - r["u"] - r["cc"] - r["cr"]
    print(f"{r['id']:58s} corpusOut={r['outCorpus']:6d} rollup={r['outRollup']:6d} total-minus-inputs={ident:6d} match={ident==r['outRollup']}")

print()
print("=" * 78)
print("[2] CONFLICT 1 — IMPLIED PRICE VECTOR (A: cache-write 3.766 vs C: 5.6-10.6)")
print("=" * 78)

# 2a. Per-run implied cache-write rate, C's method (corpus outputTokens = snapshot sums)
# and corrected (rollup output), fixing uncached $3/M, cacheRead $0.30/M, output $15/M.
def implied_w(r, out):
    resid = r["cost"] - (r["u"] * 3 + r["cr"] * 0.30 + out * 15) / 1e6
    return resid / r["cc"] * 1e6

wc = [implied_w(r, r["outCorpus"]) for r in runs]
wr = [implied_w(r, r["outRollup"]) for r in runs]
def med(xs):
    s = sorted(xs); n = len(s)
    return s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2
print("run | impliedW(corpusOut, C's method) | impliedW(rollupOut, corrected)")
for r, a, b in zip(runs, wc, wr):
    print(f"{r['id']:58s} {a:7.3f} {b:7.3f}")
we = [implied_w(r, r["outCorpus"]) for r in runs if r["elig"]]
wre = [implied_w(r, r["outRollup"]) for r in runs if r["elig"]]
print(f"C's method   (eligible): min={min(we):.3f} med={med(we):.3f} max={max(we):.3f}")
print(f"corrected    (eligible): min={min(wre):.3f} med={med(wre):.3f} max={max(wre):.3f}  (5-min TTL list = 3.75)")

# 2b. OLS price fit across 14 runs (A's claim: 2.994/3.766/0.301/14.997, max resid $0.00055)
def solve(Ain, bin_):
    n = len(Ain)
    A = [row[:] + [bin_[i]] for i, row in enumerate(Ain)]
    for c in range(n):
        p = max(range(c, n), key=lambda k: abs(A[k][c]))
        A[c], A[p] = A[p], A[c]
        for k in range(n):
            if k != c and A[c][c] != 0:
                f = A[k][c] / A[c][c]
                A[k] = [A[k][j] - f * A[c][j] for j in range(n + 1)]
    return [A[i][n] / A[i][i] for i in range(n)]

X = [[r["u"] / 1e6, r["cc"] / 1e6, r["cr"] / 1e6, r["outRollup"] / 1e6] for r in runs]
y = [r["cost"] for r in runs]
XtX = [[sum(X[k][i] * X[k][j] for k in range(len(X))) for j in range(4)] for i in range(4)]
Xty = [sum(X[k][i] * y[k] for k in range(len(X))) for i in range(4)]
beta = solve(XtX, Xty)
resid = [y[k] - sum(X[k][j] * beta[j] for j in range(4)) for k in range(len(X))]
print(f"OLS price vector (rollup out): uncached={beta[0]:.3f} cacheWrite={beta[1]:.3f} cacheRead={beta[2]:.4f} output={beta[3]:.3f} $/M")
print(f"max |residual| = ${max(abs(x) for x in resid):.5f}")
# exact-rate check: cost == (3u + 3.75cc + 0.30cr + 15out)/1e6 ?
mx = max(abs(r["cost"] - (3 * r["u"] + 3.75 * r["cc"] + 0.30 * r["cr"] + 15 * r["outRollup"]) / 1e6) for r in runs)
print(f"max |cost - listPrice(3, 3.75, 0.30, 15) w/ rollup out| = ${mx:.5f}")

# cost shares under (3, 3.75, 0.30, 15)
tot_cc = sum(r["cc"] for r in runs) * 3.75 / 1e6
tot_cr = sum(r["cr"] for r in runs) * 0.30 / 1e6
tot_ou = sum(r["outRollup"] for r in runs) * 15 / 1e6
tot_u = sum(r["u"] for r in runs) * 3 / 1e6
tot = tot_cc + tot_cr + tot_ou + tot_u
print(f"cost shares: cacheWrite={tot_cc/tot:.3f} cacheRead={tot_cr/tot:.3f} output={tot_ou/tot:.3f} uncached={tot_u/tot:.4f}")

print()
print("=" * 78)
print("[3] CONTEXT TRAJECTORY (A sect 2.1): per-run OLS C_i = C0 + s*i, R^2;")
print("    'reconstruction ratio 1.000' is an OLS identity (sum(fitted)==sum(actual))")
print("=" * 78)
print("run | N | firstReqCtx | fittedC0 | slope s | R2 | sum(fit)/sum(act)")
slopes = {}
c0s = {}
for r in runs:
    n = r["N"]; xs = list(range(1, n + 1)); ys = r["ctx"]
    mx_ = sum(xs) / n; my_ = sum(ys) / n
    sxx = sum((x - mx_) ** 2 for x in xs)
    sxy = sum((xs[i] - mx_) * (ys[i] - my_) for i in range(n))
    s = sxy / sxx
    c0 = my_ - s * mx_
    fit = [c0 + s * x for x in xs]
    sse = sum((ys[i] - fit[i]) ** 2 for i in range(n))
    sst = sum((yv - my_) ** 2 for yv in ys)
    r2 = 1 - sse / sst if sst else float("nan")
    slopes[r["id"]] = s; c0s[r["id"]] = c0
    print(f"{r['id']:58s} {n:2d} {ys[0]:7.0f} {c0:8.0f} {s:7.0f} {r2:6.3f} {sum(fit)/sum(ys):.6f}")

print()
print("slope s by repo/task (repo-invariance probe for CONFLICT 3):")
for grp, ids in [
    ("cba changesurface", [r["id"] for r in runs if "changesurface" in r["id"]]),
    ("cba globtoregexp ", [r["id"] for r in runs if "globtoregexp" in r["id"]]),
    ("cba ignorerules  ", [r["id"] for r in runs if "ignorerules" in r["id"]]),
    ("express          ", [r["id"] for r in runs if r["id"].startswith("express")]),
]:
    ss = [slopes[i] for i in ids]; cs = [c0s[i] for i in ids]
    fs = [next(r for r in runs if r["id"] == i)["ctx"][0] for i in ids]
    print(f"  {grp}: s={[round(x) for x in ss]}  fittedC0={[round(x) for x in cs]}  firstReqCtx={[round(x) for x in fs]}")

print()
print("Repo-invariant reconstruction of median ctx/request (uses ONLY each run's N +")
print("pooled cross-repo C0_first and per-task s — no repo term at all):")
allfirst = [r["ctx"][0] for r in runs]
print(f"  firstReqCtx across ALL runs: min={min(allfirst)} max={max(allfirst)}")
for r in runs:
    n = r["N"]
    o = r["o"]
    pred_med = r["ctx"][0] + slopes[r["id"]] * ((n + 1) / 2 - 1)
    print(f"  {r['id']:58s} measuredMedCtx={o['medianContextPerRequest']:8.0f} C0+s*(N-1)/2={pred_med:8.0f}")

# cross-repo: what does a cba-pooled model predict for express medians?
cba_s = [slopes[r["id"]] for r in runs if r["repo"] == "cba-ai-layer1" and r["type"] == "test_expansion"]
cba_c0 = [r["ctx"][0] for r in runs if r["repo"] == "cba-ai-layer1"]
s_pool = med(cba_s); c0_pool = med(cba_c0)
print(f"  cba-pooled (test_expansion) s={s_pool:.0f}, c0={c0_pool:.0f} -> express predictions:")
for r in runs:
    if r["repo"] == "express":
        pred = c0_pool + s_pool * ((r["N"] + 1) / 2 - 1)
        print(f"    {r['id']:56s} N={r['N']:2d} predMedCtx={pred:7.0f} measured={r['o']['medianContextPerRequest']:7.0f} ratio={pred/r['o']['medianContextPerRequest']:.3f}")

print()
print("=" * 78)
print("[4] C4 LOREPO (fit express -> score cba): CANCELLATION DECOMPOSITION")
print("=" * 78)
# reproduce fit-candidates.ts C4 fitted on the 3 eligible express runs
ex = [r for r in runs if r["repo"] == "express" and r["elig"]]
cb = [r for r in runs if r["repo"] == "cba-ai-layer1" and r["elig"]]

def mapped_ctx(o):
    import math as m
    decades = m.log10(o["repositoryLinesOfCode"] / 60000)
    packages = o["repositoryPackages"]
    if packages and packages > 1:
        sat = min(1, m.log10(packages) / m.log10(20))
        structural = 1 + 0.25 * sat
    elif o["monorepo"]:
        structural = 1.125
    else:
        structural = 1
    mapped = (50000 + 20000 * decades) * structural
    return min(max(mapped, 15000), 200000)

req_te = med([math.log(r["N"]) for r in ex])          # all express are test_expansion
kctx = med([math.log(r["tok"] / (r["N"] * mapped_ctx(r["o"]))) for r in ex])
print(f"fit on express: requests[test_expansion]=global={math.exp(req_te):.2f}, k_ctx={math.exp(kctx):.3f}")
print(f"mapped ctx: express={mapped_ctx(ex[0]['o']):.0f}, cba={mapped_ctx(cb[0]['o']):.0f}")
print("cba run | actN | predN | actTok/req | predTok/req | predTok/actTok | reqRatio x perReqRatio")
for r in cb:
    predN = math.exp(req_te)
    predTokPerReq = mapped_ctx(r["o"]) * math.exp(kctx)
    predTok = predN * predTokPerReq
    rr = predN / r["N"]; pr = predTokPerReq / (r["tok"] / r["N"])
    print(f"{r['id']:58s} {r['N']:2d} {predN:5.2f} {r['tok']/r['N']:7.0f} {predTokPerReq:7.0f} {predTok/r['tok']:6.3f} = {rr:.3f} x {pr:.3f}")

print()
print("=" * 78)
print("[5] D's TABLE SPOT-CHECKS + the criteria-scaling claim")
print("=" * 78)
def geosd(xs):
    ls = [math.log(x) for x in xs]
    m_ = sum(ls) / len(ls)
    v = sum((l - m_) ** 2 for l in ls) / (len(ls) - 1)
    return math.exp(math.sqrt(v))
tpr = [r["tok"] / r["N"] for r in runs]
nreq = [r["N"] for r in runs]
rpac = [r["N"] / r["o"]["acceptanceCriteriaCount"] for r in runs]
rpeh = [r["N"] / r["o"]["humanEquivalentEffortHours"] for r in runs]
outpt = [(r["tok"] - r["u"] - r["cc"] - r["cr"]) / r["o"]["turns"] for r in runs]
print(f"tokens/request: geoSD={geosd(tpr):.3f} (D: 1.097)   requests: geoSD={geosd(nreq):.3f} (D: 1.301)")
print(f"requests/AC:    geoSD={geosd(rpac):.3f} (D: 1.349)   requests/effort-h: geoSD={geosd(rpeh):.3f} (D: 1.577)")
print(f"output/turn:    min={min(outpt):.0f} med={med(outpt):.0f} max={max(outpt):.0f} (D: 426-1728 med ~900)")
print("=> requests/AC geoSD WORSE than raw requests: criteria carry no predictive signal in-corpus")

# production implied requests (D says 'loops x 1.456 = 47-93')
LPH = {"simple": 10, "medium": 8}
seen = set()
print("implied production requests per task group (expectedAgentHours x loopsPerHour x 1.456):")
for r in runs:
    key = r["task"]
    if key in seen: continue
    seen.add(key)
    fh = r["o"]["forecast"]["agentHours"]["expected"]
    lph = LPH[r["o"]["taskComplexity"]]
    print(f"  {key:42s} {fh} h x {lph}/h x 1.456 = {fh*lph*1.456:.1f} requests (measured {min(x['N'] for x in runs if x['task']==key)}-{max(x['N'] for x in runs if x['task']==key)})")

print()
print("=" * 78)
print("[6] B's HOUR-ERROR DECOMPOSITION (159x shared, x/1.5 between, x/1.13 within)")
print("=" * 78)
groups = {}
for r in runs:
    groups.setdefault(r["task"], []).append(math.log(r["o"]["forecast"]["agentHours"]["expected"] / r["hrs"]))
allln = [x for g in groups.values() for x in g]
gm = sum(allln) / len(allln)
gmeans = {k: sum(v) / len(v) for k, v in groups.items()}
between = math.sqrt(sum((m_ - gm) ** 2 for m_ in gmeans.values()) / (len(gmeans) - 1))
within_num = sum(sum((x - gmeans[k]) ** 2 for x in v) for k, v in groups.items())
within_df = sum(len(v) - 1 for v in groups.values())
within = math.sqrt(within_num / within_df)
print(f"shared offset e^{gm:.3f} = {math.exp(gm):.1f}x ; between-group sd(ln)={between:.3f} ; within sd(ln)={within:.3f}")

print()
print("=" * 78)
print("[7] A's LATENCY LAW + COVERAGE CLAIM")
print("=" * 78)
xs = [r["outRollup"] / r["N"] for r in runs]
ys = [r["apiH"] * 3600 / r["N"] for r in runs]
n = len(xs)
mx_ = sum(xs) / n; my_ = sum(ys) / n
sxx = sum((x - mx_) ** 2 for x in xs); syy = sum((yv - my_) ** 2 for yv in ys)
sxy = sum((xs[i] - mx_) * (ys[i] - my_) for i in range(n))
slope = sxy / sxx; icept = my_ - slope * mx_
corr = sxy / math.sqrt(sxx * syy)
print(f"apiSec/req = {icept:.2f} + {slope:.5f} * outTok/req ; corr={corr:.3f}  (A: 1.87 + 0.00860, corr 0.979)")

print("coverage: LogNormal(group geomean, 0.30), P5-P95 = +/-1.6449*0.30=0.4935 in ln:")
for k, ids in [(t, [r for r in runs if r["task"] == t]) for t in dict.fromkeys(r["task"] for r in runs)]:
    ls = [math.log(r["tok"]) for r in ids]
    g = sum(ls) / len(ls)
    worst = max(abs(l - g) for l in ls)
    print(f"  {k:42s} max|ln(x/gm)|={worst:.3f} inside={worst<=0.4935} (IN-SAMPLE: gm fit on same runs)")

print()
print("=" * 78)
print("[8] EXTRAPOLATION: A's quadratic vs C4/D linear at N=300 (outside support)")
print("=" * 78)
C0, s, tokreq = 40000, 2332, 57088
for N in (10, 18, 40, 100, 300):
    quad = N * C0 + s * N * (N - 1) / 2
    lin = N * tokreq
    print(f"  N={N:3d}: A-quadratic={quad/1e6:8.2f}M  linear(C4/D)={lin/1e6:7.2f}M  ratio={quad/lin:.2f}  avgCtx/req={quad/N/1000:.0f}k")

print()
print("=" * 78)
print("[9] C's NOISE FLOOR + C2 FACTORS (reproduction)")
print("=" * 78)
def sdln(rs, f):
    ls = [math.log(f(r)) for r in rs]
    m_ = sum(ls) / len(ls)
    return math.sqrt(sum((l - m_) ** 2 for l in ls) / (len(ls) - 1))
el = [r for r in runs if r["elig"]]
for nm, f in [("tokens", lambda r: r["tok"]), ("cost", lambda r: r["cost"]), ("hours", lambda r: r["hrs"])]:
    parts = []
    for t in ["cba-globtoregexp-test-expansion", "express-utils-test-expansion", "cba-changesurface-match-feature"]:
        g = [r for r in el if r["task"] == t]
        parts.append((sdln(g, f), len(g) - 1))
    pooled2 = math.sqrt(sum(s_ * s_ * df for s_, df in parts[:2]) / sum(df for _, df in parts[:2]))
    print(f"  {nm}: pooled(2-group)={pooled2:.3f}", end="")
    pooled3 = math.sqrt(sum(s_ * s_ * df for s_, df in parts) / sum(df for _, df in parts))
    print(f" pooled(3-group)={pooled3:.3f}")
kt = med([math.log(r["tok"] / r["o"]["forecast"]["totalTokens"]["expected"]) for r in el])
kc = med([math.log(r["cost"] / r["o"]["forecast"]["costUsd"]["expected"]) for r in el])
kh = med([math.log(r["hrs"] / r["o"]["forecast"]["agentHours"]["expected"]) for r in el])
print(f"  C2 factors: tokens /{1/math.exp(kt):.2f} cost /{1/math.exp(kc):.2f} hours /{1/math.exp(kh):.1f} (C: 5.16 / 12.0 / 146)")

print()
print("[10] median attempt (B's ~0.025h / 0.6M / $0.45):",
      f"hours={med([r['hrs'] for r in el]):.4f} tokens={med([r['tok'] for r in el])/1e6:.3f}M cost=${med([r['cost'] for r in el]):.3f}")

print()
print("=" * 78)
print("[11] NULL-MODEL BASELINE (predict fit-set geomean; no features at all)")
print("=" * 78)
def geomean(xs): return math.exp(sum(math.log(x) for x in xs) / len(xs))
def null_scheme(folds, f):
    errs = []
    for tr, te in folds:
        g = geomean([f(r) for r in tr])
        for r in te: errs.append(abs(math.log(g / f(r))))
    s = sorted(errs); n = len(s)
    return (s[n//2] if n % 2 else (s[n//2-1]+s[n//2])/2), max(errs)
loro = [([x for x in el if x is not r], [r]) for r in el]
tids = list(dict.fromkeys(r["task"] for r in el))
logo = [([x for x in el if x["task"] != t], [x for x in el if x["task"] == t]) for t in tids]
repos = list(dict.fromkeys(r["repo"] for r in el))
lorepo = [([x for x in el if x["repo"] != rp], [x for x in el if x["repo"] == rp]) for rp in repos]
for nm, f in [("tokens", lambda r: r["tok"]), ("cost", lambda r: r["cost"]), ("hours", lambda r: r["hrs"])]:
    for sn, folds in [("LORO", loro), ("LOGO", logo), ("LOREPO", lorepo)]:
        m_, mx_ = null_scheme(folds, f)
        print(f"  NULL | {sn:6s} | {nm:6s} | med|lnErr|={m_:.3f} max={mx_:.3f}")

print()
print("=" * 78)
print("[12] C4 LOREPO reverse direction (fit cba -> score express): decomposition")
print("=" * 78)
req_by_type = {}
for r in cb:
    req_by_type.setdefault(r["type"], []).append(math.log(r["N"]))
kctx_cba = med([math.log(r["tok"] / (r["N"] * mapped_ctx(r["o"]))) for r in cb])
predN_te = math.exp(med(req_by_type["test_expansion"]))
print(f"fit on cba: requests[test_expansion]={predN_te:.2f}, k_ctx={math.exp(kctx_cba):.3f}")
for r in ex:
    predTokPerReq = mapped_ctx(r["o"]) * math.exp(kctx_cba)
    predTok = predN_te * predTokPerReq
    rr = predN_te / r["N"]; pr = predTokPerReq / (r["tok"] / r["N"])
    print(f"{r['id']:56s} actN={r['N']:2d} predTok/actTok={predTok/r['tok']:.3f} = reqRatio {rr:.3f} x perReqRatio {pr:.3f}")

print()
print("=" * 78)
print("[13] s x N ANTI-CORRELATION: total session context growth B = s*(N-1) per run")
print("=" * 78)
print("run | N | s | s*(N-1) (approx total context growth over session)")
byg = {}
for r in runs:
    b = slopes[r["id"]] * (r["N"] - 1)
    byg.setdefault(r["task"], []).append((r["N"], slopes[r["id"]], b))
    print(f"{r['id']:58s} {r['N']:2d} {slopes[r['id']]:6.0f} {b:7.0f}")
for t, v in byg.items():
    bs = [b for _, _, b in v]
    print(f"  {t:42s} B range {min(bs):.0f}-{max(bs):.0f} (max/min {max(bs)/min(bs):.2f}) vs N range {min(n for n,_,_ in v)}-{max(n for n,_,_ in v)}")
ns = [r["N"] for r in runs]; ss = [slopes[r["id"]] for r in runs]
lns, lss = [math.log(x) for x in ns], [math.log(x) for x in ss]
mn, ms = sum(lns)/len(lns), sum(lss)/len(lss)
num = sum((lns[i]-mn)*(lss[i]-ms) for i in range(len(ns)))
den = math.sqrt(sum((l-mn)**2 for l in lns) * sum((l-ms)**2 for l in lss))
print(f"corr(ln N, ln s) across 14 runs = {num/den:.3f}  (A's Model A samples them INDEPENDENTLY)")
# within globtoregexp only (5 reps, identical task):
g5 = [(r["N"], slopes[r["id"]]) for r in runs if "globtoregexp" in r["id"]]
lns = [math.log(n) for n, _ in g5]; lss = [math.log(s_) for _, s_ in g5]
mn, ms = sum(lns)/5, sum(lss)/5
num = sum((lns[i]-mn)*(lss[i]-ms) for i in range(5))
den = math.sqrt(sum((l-mn)**2 for l in lns) * sum((l-ms)**2 for l in lss))
print(f"corr(ln N, ln s) within globtoregexp 5 reps = {num/den:.3f}")

print()
print("=" * 78)
print("[14] CORRECTED composition-derived cost rate (C's 0.689 $/M artifact check)")
print("=" * 78)
fC = med([r["cc"] / r["tok"] for r in el])
fO = med([r["outRollup"] / r["tok"] for r in el])
fU = med([r["u"] / r["tok"] for r in el])
fR = med([r["cr"] / r["tok"] for r in el])
sm = fC + fO + fU + fR
rate = (fU / sm) * 3 + (fC / sm) * 3.75 + (fR / sm) * 0.30 + (fO / sm) * 15
actual_rate = med([r["cost"] / r["tok"] * 1e6 for r in el])
print(f"eligible median fractions: cacheWrite={fC:.4f} output(rollup)={fO:.5f} cacheRead={fR:.4f}")
print(f"corrected composition rate = {rate:.4f} $/M  vs C's artifact rate 0.689 $/M  vs actual median cost/token {actual_rate:.4f} $/M")

print()
print("[15] trajectory shape: median ctx vs linear-midpoint mismatch (concavity)")
for r in runs:
    mid = (c0s[r["id"]] + slopes[r["id"]]) + slopes[r["id"]] * (r["N"] - 1) / 2
    print(f"  {r['id']:58s} measuredMed/linearMid = {r['o']['medianContextPerRequest']/mid:.3f}")
