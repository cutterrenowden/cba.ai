# Agent A scratch analysis: short-horizon forecasting model calibration
# Reads corpus-v1.json + raw benchmark records. FREE analysis only; writes nothing
# outside stdout. Run:  python packages/evals/scripts/scratch-a/analyze_corpus.py
import json, math, os, glob, statistics as st

ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "results")
CORPUS = os.path.join(ROOT, "calibration", "corpus-v1.json")
BENCH = os.path.join(ROOT, "benchmark")

with open(CORPUS) as f:
    corpus = json.load(f)
obs = corpus["observations"]

# ---- attach raw-record data (true output tokens, per-request context rows) ----
raw_by_run = {}
for p in glob.glob(os.path.join(BENCH, "*", "*", "*.json")):
    try:
        with open(p) as f:
            d = json.load(f)
        rid = d.get("execution", {}).get("directUsage", {}).get("runId")
        if rid:
            raw_by_run[rid] = d
    except Exception:
        pass

def geo_stats(xs):
    ls = [math.log(x) for x in xs]
    mu = st.mean(ls)
    sd = st.pstdev(ls) if len(ls) > 1 else 0.0
    return math.exp(mu), math.exp(sd), sd  # geomean, GSD, log-sd

rows = []
for o in obs:
    rid = o["runId"]
    raw = raw_by_run.get(rid)
    true_out = None
    ctx_series = []  # implementer per-request input context
    if raw:
        du = raw["execution"]["directUsage"]
        true_out = du["totals"]["outputTokens"]
        impl = [r for r in du["requests"] if r.get("role") == "implementer"]
        impl.sort(key=lambda r: r["index"])
        ctx_series = [r["uncachedInputTokens"] + r["cacheCreationInputTokens"] + r["cacheReadInputTokens"] for r in impl]
    n = o["implementerApiRequests"]
    tot = o["implementationTotalTokens"]
    hrs = o["activeAgentHours"]
    api = o["apiDurationHours"]
    r = dict(
        runId=rid, task=o["taskId"], ttype=o["taskType"], cx=o["taskComplexity"],
        eligible=o["confirmatoryEligible"], heh=o["humanEquivalentEffortHours"],
        ac=o["acceptanceCriteriaCount"], accmd=o["acceptanceCommandCount"],
        backlog=o["backlogItemCount"], turns=o["turns"], nreq=n,
        tools=o["toolCalls"], toolmix=o["toolCallsByName"],
        completed=o["taskCompleted"], scope=o["completedScopeFraction"],
        tok=tot, cost=o["implementationCostUsd"], hrs=hrs, api=api,
        elapsed=o["elapsedHours"], medctx=o["medianContextPerRequest"],
        unc=o["uncachedInputTokens"], cc=o["cacheCreationTokens"], cr=o["cacheReadTokens"],
        out_snapshot=o["outputTokens"], out_true=true_out,
        ev_req=o["evaluatorRequests"], ev_tok=o["evaluatorTokens"], ev_cost=o["evaluatorCostUsd"],
        fc_tok=o["forecast"]["totalTokens"]["expected"],
        fc_cost=o["forecast"]["costUsd"]["expected"],
        fc_hrs=o["forecast"]["agentHours"]["expected"],
        ctx=ctx_series,
    )
    r["tok_per_req"] = tot / n
    r["sec_per_req_api"] = api * 3600 / n
    r["sec_per_req_wall"] = hrs * 3600 / n
    r["overhead_frac"] = (o["elapsedHours"] - api) / o["elapsedHours"]
    r["out_per_req"] = (true_out / n) if true_out else None
    r["cost_per_Mtok"] = o["implementationCostUsd"] / tot * 1e6
    rows.append(r)

print("=" * 100)
print("PER-RUN DERIVED TABLE (implementation only; out_true = rollup output tokens)")
hdr = f"{'runId':<52}{'nreq':>5}{'tok':>9}{'out':>6}{'cost':>7}{'hrs':>8}{'s/req':>7}{'tok/req':>9}{'$/Mtok':>8}"
print(hdr)
for r in rows:
    print(f"{r['runId']:<52}{r['nreq']:>5}{r['tok']:>9}{str(r['out_true']):>6}{r['cost']:>7.3f}{r['hrs']:>8.4f}{r['sec_per_req_wall']:>7.1f}{r['tok_per_req']:>9.0f}{r['cost_per_Mtok']:>8.2f}")

# ---- repeated-task groups ----
groups = {}
for r in rows:
    groups.setdefault(r["task"], []).append(r)

print()
print("=" * 100)
print("REPEATED-TASK GROUP DISPERSION (all runs incl. flagged; genuine inefficiency is data)")
for t, g in groups.items():
    if len(g) < 2:
        continue
    for metric, key in [("requests", "nreq"), ("tokens", "tok"), ("costUsd", "cost"), ("activeHours", "hrs")]:
        xs = [x[key] for x in g]
        gm, gsd, lsd = geo_stats(xs)
        cv = st.pstdev(xs) / st.mean(xs)
        print(f"{t:<38}{metric:<12} n={len(g)} min={min(xs):.4g} max={max(xs):.4g} geomean={gm:.4g} GSD={gsd:.3f} logSD={lsd:.3f} CV={cv:.3f} max/min={max(xs)/min(xs):.2f}")
    print()

# pooled log-sd across groups (tokens, requests, hours) - variance pooled by group
def pooled_logsd(key):
    num = 0.0; den = 0
    for t, g in groups.items():
        if len(g) < 2: continue
        ls = [math.log(x[key]) for x in g]
        m = st.mean(ls)
        num += sum((l - m) ** 2 for l in ls)
        den += len(g) - 1
    return math.sqrt(num / den)

for key in ["nreq", "tok", "cost", "hrs"]:
    s = pooled_logsd(key)
    print(f"POOLED within-task logSD[{key}] = {s:.3f}  (GSD {math.exp(s):.3f}; x{math.exp(1.645*s):.2f} at 90th pct vs median)")

# ---- predictors of request count ----
print()
print("=" * 100)
print("TASK-LEVEL MEDIANS vs CANDIDATE PREDICTORS")
print(f"{'task':<38}{'type':<17}{'cx':<7}{'heh':>4}{'AC':>3}{'cmd':>4}{'bkl':>4}{'medReq':>7}{'medTok':>9}{'medHrs':>8}{'scope':>6}")
for t, g in groups.items():
    reqs = st.median([x["nreq"] for x in g])
    toks = st.median([x["tok"] for x in g])
    hrs = st.median([x["hrs"] for x in g])
    e = g[0]
    print(f"{t:<38}{e['ttype']:<17}{e['cx']:<7}{e['heh']:>4}{e['ac']:>3}{e['accmd']:>4}{e['backlog']:>4}{reqs:>7.1f}{toks:>9.0f}{hrs:>8.4f}{e['scope']:>6.2f}")

# ---- tool mix by task type ----
print()
print("TOOL MIX per run (Bash=verify/test cycles, Edit/Write=mutation, Read/Grep=explore)")
for t, g in groups.items():
    for r in g:
        tm = r["toolmix"]
        b = tm.get("Bash", 0); ed = tm.get("Edit", 0) + tm.get("Write", 0); ex = tm.get("Read", 0) + tm.get("Grep", 0)
        print(f"{r['runId']:<52} Bash={b} Edit/Write={ed} Read/Grep={ex} tools={r['tools']} nreq={r['nreq']} turns={r['turns']}")

# aggregate tool shares by task type
print()
by_type = {}
for r in rows:
    d = by_type.setdefault(r["ttype"], dict(b=0, m=0, e=0, tools=0, req=0, runs=0))
    tm = r["toolmix"]
    d["b"] += tm.get("Bash", 0); d["m"] += tm.get("Edit", 0) + tm.get("Write", 0)
    d["e"] += tm.get("Read", 0) + tm.get("Grep", 0); d["tools"] += r["tools"]; d["req"] += r["nreq"]; d["runs"] += 1
for t, d in by_type.items():
    print(f"{t}: runs={d['runs']} Bash share={d['b']/d['tools']:.2f} mutate share={d['m']/d['tools']:.2f} explore share={d['e']/d['tools']:.2f} tools/req={d['tools']/d['req']:.2f}")

# ---- hours model: seconds per request ----
print()
print("=" * 100)
print("RUNTIME STRUCTURE: wall seconds/request and api vs elapsed")
spr = [r["sec_per_req_wall"] for r in rows]
spra = [r["sec_per_req_api"] for r in rows]
ovh = [r["overhead_frac"] for r in rows]
gm, gsd, lsd = geo_stats(spr)
print(f"wall sec/request: min={min(spr):.1f} max={max(spr):.1f} geomean={gm:.1f} GSD={gsd:.2f}")
gm2, gsd2, _ = geo_stats(spra)
print(f"api  sec/request: min={min(spra):.1f} max={max(spra):.1f} geomean={gm2:.1f} GSD={gsd2:.2f}")
print(f"non-api overhead fraction of elapsed: min={min(ovh):.3f} max={max(ovh):.3f} mean={st.mean(ovh):.3f}")
# per task type
for t in by_type:
    xs = [r["sec_per_req_wall"] for r in rows if r["ttype"] == t]
    print(f"  {t}: wall sec/req geomean={geo_stats(xs)[0]:.1f} (n={len(xs)})")
# does sec/req correlate with output tokens per request?
xs = [(r["out_per_req"], r["sec_per_req_api"]) for r in rows if r["out_per_req"]]
mx = st.mean([a for a, _ in xs]); my = st.mean([b for _, b in xs])
cov = sum((a - mx) * (b - my) for a, b in xs)
vx = sum((a - mx) ** 2 for a, _ in xs); vy = sum((b - my) ** 2 for _, b in xs)
print(f"corr(outputTokens/req, apiSec/req) = {cov/math.sqrt(vx*vy):.3f}  (n={len(xs)})")
print("out_true tokens/request:", sorted(round(r['out_per_req']) for r in rows if r['out_per_req']))

# ---- token composition ----
print()
print("=" * 100)
print("TOKEN COMPOSITION (fractions of implementationTotalTokens)")
for r in rows:
    if r["out_true"] is None: continue
    t = r["tok"]
    print(f"{r['runId']:<52} unc={r['unc']/t:.4f} cacheCreate={r['cc']/t:.3f} cacheRead={r['cr']/t:.3f} out={r['out_true']/t:.4f}")

# implied price vector via least squares on (unc, cc, cr, out) -> cost
import itertools
X = [(r["unc"], r["cc"], r["cr"], r["out_true"]) for r in rows if r["out_true"] is not None]
y = [r["cost"] for r in rows if r["out_true"] is not None]
# normal equations 4x4
def lstsq(X, y):
    k = len(X[0])
    A = [[sum(X[i][a] * X[i][b] for i in range(len(X))) for b in range(k)] for a in range(k)]
    B = [sum(X[i][a] * y[i] for i in range(len(X))) for a in range(k)]
    # gaussian elimination
    for c in range(k):
        p = max(range(c, k), key=lambda r_: abs(A[r_][c]))
        A[c], A[p] = A[p], A[c]; B[c], B[p] = B[p], B[c]
        for r_ in range(c + 1, k):
            f = A[r_][c] / A[c][c]
            for cc_ in range(c, k): A[r_][cc_] -= f * A[c][cc_]
            B[r_] -= f * B[c]
    beta = [0.0] * k
    for r_ in range(k - 1, -1, -1):
        beta[r_] = (B[r_] - sum(A[r_][c] * beta[c] for c in range(r_ + 1, k))) / A[r_][r_]
    return beta
beta = lstsq(X, y)
print()
print(f"IMPLIED $/Mtok from least squares (unc, cacheCreate, cacheRead, output): {[round(b*1e6,3) for b in beta]}")
resid = [y[i] - sum(X[i][j] * beta[j] for j in range(4)) for i in range(len(y))]
print(f"max |resid| = {max(abs(e) for e in resid):.5f} USD (fit quality)")
# cost share decomposition with implied prices
sh = [0, 0, 0, 0]
for i in range(len(y)):
    for j in range(4): sh[j] += X[i][j] * beta[j]
tot_c = sum(sh)
print(f"cost shares across corpus: unc={sh[0]/tot_c:.3f} cacheCreate={sh[1]/tot_c:.3f} cacheRead={sh[2]/tot_c:.3f} output={sh[3]/tot_c:.3f}")

# ---- context trajectory: fit ctx_i = a + b*i per run ----
print()
print("=" * 100)
print("CONTEXT TRAJECTORY per run: linear fit input-context vs request index (implementer)")
slopes = []
intercepts = []
for r in rows:
    c = r["ctx"]
    if len(c) < 3: continue
    n = len(c)
    xs_ = list(range(n))
    mx = st.mean(xs_); my = st.mean(c)
    b = sum((xs_[i] - mx) * (c[i] - my) for i in range(n)) / sum((x - mx) ** 2 for x in xs_)
    a = my - b * mx
    # check reconstruction: sum(a+b*i) vs actual input token sum
    inp = r["unc"] + r["cc"] + r["cr"]
    pred = sum(a + b * i for i in xs_)
    slopes.append(b); intercepts.append(a)
    print(f"{r['runId']:<52} C0={a:>8.0f} slope={b:>7.0f}/req reconstr={pred/inp:.3f} first={c[0]} last={c[-1]}")
print(f"slope: min={min(slopes):.0f} max={max(slopes):.0f} median={st.median(slopes):.0f}")
print(f"C0   : min={min(intercepts):.0f} max={max(intercepts):.0f} median={st.median(intercepts):.0f}")

# ---- evaluator (verification) burden, kept separate ----
print()
print("=" * 100)
print("EVALUATOR (separate; verification cost model input)")
ratio = [r["ev_tok"] / r["tok"] for r in rows]
cratio = [r["ev_cost"] / r["cost"] for r in rows]
print(f"evaluatorTokens/implTokens: min={min(ratio):.2f} max={max(ratio):.2f} median={st.median(ratio):.2f}")
print(f"evaluatorCost/implCost   : min={min(cratio):.2f} max={max(cratio):.2f} median={st.median(cratio):.2f}")

# ---- frozen forecast vs actual (honesty check on current model) ----
print()
print("=" * 100)
print("FROZEN FORECAST (expected) / ACTUAL ratios per run")
for r in rows:
    print(f"{r['runId']:<52} tok x{r['fc_tok']/r['tok']:>7.1f}  cost x{r['fc_cost']/r['cost']:>7.1f}  hours x{r['fc_hrs']/r['hrs']:>8.0f}")

# ---- candidate model back-tests (leave-one-group-out is impossible with 4 groups; do in-sample honestly) ----
print()
print("=" * 100)
print("BACK-TEST: Model A structural  tok_hat = N*(C0 + s*(N-1)/2) + out/req*N   using corpus-median C0, s, out/req")
C0m = st.median(intercepts); sm = st.median(slopes)
outm = st.median([r["out_per_req"] for r in rows if r["out_per_req"]])
for r in rows:
    N = r["nreq"]
    tok_hat = N * C0m + sm * N * (N - 1) / 2 + outm * N
    print(f"{r['runId']:<52} N={N:>3} tok_hat={tok_hat:>9.0f} actual={r['tok']:>9} ratio={tok_hat/r['tok']:.2f}")
