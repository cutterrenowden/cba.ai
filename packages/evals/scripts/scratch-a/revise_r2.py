# Agent A round-2 revision analysis. Addresses E's objections A1-A5 with recomputation.
# Reads corpus-v2.json + raw benchmark records. FREE only; read-only on results.
# Run: cd packages/evals && python scripts/scratch-a/revise_r2.py
import json, math, os, glob, statistics as st

ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "results")
v2 = json.load(open(os.path.join(ROOT, "calibration", "corpus-v2.json")))
obs = v2["observations"]

raw = {}
for p in glob.glob(os.path.join(ROOT, "benchmark", "*", "*", "*.json")):
    d = json.load(open(p))
    rid = d.get("execution", {}).get("directUsage", {}).get("runId")
    if rid: raw[rid] = d

runs = []
for o in obs:
    reqs = sorted([r for r in raw[o["runId"]]["execution"]["directUsage"]["requests"] if r["role"] == "implementer"], key=lambda r: r["index"])
    ctx = [r["uncachedInputTokens"] + r["cacheCreationInputTokens"] + r["cacheReadInputTokens"] for r in reqs]
    runs.append(dict(o=o, ctx=ctx, rid=o["runId"], task=o["taskId"], N=o["implementerApiRequests"],
                     tok=o["implementationTotalTokens"], out=o["outputTokens"]))

print("[R1] corpus-v2 outputTokens vs raw rollup totals")
ok = all(r["o"]["outputTokens"] == raw[r["rid"]]["execution"]["directUsage"]["totals"]["outputTokens"] for r in runs)
print("  all 14 rows match raw rollups:", ok)
print("  input identity: max |implTotal - (unc+cc+cr+out)| =",
      max(abs(r["tok"] - (r["o"]["uncachedInputTokens"] + r["o"]["cacheCreationTokens"] + r["o"]["cacheReadTokens"] + r["out"])) for r in runs))

# ---------- [R2] trajectory shape: linear R2 vs saturating fit; floor/budget/deficit ----------
print()
print("[R2] per-run trajectory: linear R2, saturating-exponential R2, floor C0, budget B, deficit D")
def lin_r2(c):
    n = len(c); xs = list(range(n))
    mx, my = st.mean(xs), st.mean(c)
    b = sum((x - mx) * (y - my) for x, y in zip(xs, c)) / sum((x - mx) ** 2 for x in xs)
    a = my - b * mx
    ss_res = sum((y - (a + b * x)) ** 2 for x, y in zip(xs, c))
    ss_tot = sum((y - my) ** 2 for y in c)
    return 1 - ss_res / ss_tot, b

def sat_fit(c):
    # C_i = P - (P - C0)*exp(-i/tau); grid tau, closed-form-ish via C0=c[0], P grid
    n = len(c); best = None
    c0 = c[0]
    for tau in [x / 4 for x in range(1, 41)]:
        # given tau and C0, OLS for P: C_i = P*(1-e_i) + C0*e_i, e_i=exp(-i/tau)
        e = [math.exp(-i / tau) for i in range(n)]
        num = sum((c[i] - c0 * e[i]) * (1 - e[i]) for i in range(n))
        den = sum((1 - e[i]) ** 2 for i in range(n))
        P = num / den if den > 0 else c0
        ss = sum((c[i] - (P * (1 - e[i]) + c0 * e[i])) ** 2 for i in range(n))
        if best is None or ss < best[0]: best = (ss, P, tau)
    ss, P, tau = best
    ss_tot = sum((y - st.mean(c)) ** 2 for y in c)
    return 1 - ss / ss_tot, P, tau

stats = {}
for r in runs:
    c = r["ctx"]; N = r["N"]
    r2l, slope = lin_r2(c)
    r2s, P, tau = sat_fit(c)
    Pobs = max(c)                      # observed plateau (max context)
    B = c[-1] - c[0]                   # session context growth budget (E's s*(N-1))
    D = sum(Pobs - ci for ci in c)     # ramp deficit vs plateau: input = Pobs*N - D exactly
    inp = sum(c)
    r.update(r2l=r2l, slope=slope, r2s=r2s, Pfit=P, tau=tau, Pobs=Pobs, B=B, D=D, inp=inp)
    print(f"  {r['rid']:<52} N={N:>3} R2lin={r2l:.3f} R2sat={r2s:.3f} tau={tau:.2f} C0={c[0]:>6} Pobs={Pobs:>6} B={B:>6} D={D:>7}")
    stats.setdefault(r["task"], []).append(r)

print("  task-group medians:")
for t, g in stats.items():
    print(f"    {t:<38} C0={st.median([x['ctx'][0] for x in g]):>7.0f} Pobs={st.median([x['Pobs'] for x in g]):>7.0f} B={st.median([x['B'] for x in g]):>7.0f} D={st.median([x['D'] for x in g]):>8.0f} tau={st.median([x['tau'] for x in g]):.2f}")

# ---------- [R3] N-s dependence vs N-B / N-D dependence ----------
print()
print("[R3] dependence structure (reproducing E, then testing the new parameterization)")
def corr(xs, ys):
    mx, my = st.mean(xs), st.mean(ys)
    cov = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    vx = sum((x - mx) ** 2 for x in xs); vy = sum((y - my) ** 2 for y in ys)
    return cov / math.sqrt(vx * vy) if vx > 0 and vy > 0 else float('nan')
lnN = [math.log(r["N"]) for r in runs]; lns = [math.log(r["slope"]) for r in runs]
print(f"  corr(ln N, ln s_linfit) all 14: {corr(lnN, lns):.3f}")
gg = stats["cba-globtoregexp-test-expansion"]
print(f"  corr(ln N, ln s_linfit) globtoregexp reps: {corr([math.log(r['N']) for r in gg], [math.log(r['slope']) for r in gg]):.3f}")
print(f"  corr(ln N, ln B) globtoregexp reps: {corr([math.log(r['N']) for r in gg], [math.log(r['B']) for r in gg]):.3f}")
print(f"  corr(ln N, ln Pobs) globtoregexp reps: {corr([math.log(r['N']) for r in gg], [math.log(r['Pobs']) for r in gg]):.3f}")
print(f"  globtoregexp B values (N=9..18): {[(r['N'], r['B']) for r in sorted(gg, key=lambda x: x['N'])]}")
print(f"  globtoregexp s values           : {[(r['N'], round(r['slope'])) for r in sorted(gg, key=lambda x: x['N'])]}")

# elasticity of tokens wrt N within groups (pooled): linear model predicts ~<=1, quadratic ~1.3+
print("  within-group regression ln(tok) on ln(N):")
num = den = 0.0
for t, g in stats.items():
    if len(g) < 2: continue
    x = [math.log(r["N"]) for r in g]; y = [math.log(r["tok"]) for r in g]
    mx, my = st.mean(x), st.mean(y)
    num += sum((a - mx) * (b - my) for a, b in zip(x, y)); den += sum((a - mx) ** 2 for a in x)
    if len(g) >= 3:
        sl = sum((a-mx)*(b-my) for a,b in zip(x,y))/sum((a-mx)**2 for a in x)
        print(f"    {t}: elasticity={sl:.3f} (n={len(g)})")
print(f"    POOLED elasticity d ln tok / d ln N = {num/den:.3f}  (linear-in-N predicts <=1; quadratic predicts ~1.3-1.5 at N=7-18)")

# what the old quadratic implies for logSD_tok given logSD_N: d ln tok/d ln N at N=11, s=2332, C0=44684
N0, s0, C00 = 11, 2332, 44684
dlntok_quad = (C00 * N0 + s0 * N0 * (N0 - 0.5)) / (C00 * N0 + s0 * N0 * (N0 - 1) / 2)  # ~ elasticity
print(f"    quadratic-model elasticity at N=11: {dlntok_quad:.3f}; observed pooled logSD tok/logSD N = {0.207/0.202:.3f}")

# ---------- [R4] new transform + honest out-of-sample (LOGO) check ----------
print()
print("[R4] NEW MODEL input = Pobs*N - D (identity), forecast form tok_hat = P*N - D + omega*N")
print("  LOGO: P, D, omega medians from OTHER task groups; N = actual run N")
for t, g in stats.items():
    others = [r for r in runs if r["task"] != t]
    P = st.median([r["Pobs"] for r in others]); D = st.median([r["D"] for r in others])
    om = st.median([r["out"] / r["N"] for r in others])
    for r in g:
        hat = P * r["N"] - D + om * r["N"]
        print(f"    {r['rid']:<52} N={r['N']:>3} hat={hat:>9.0f} actual={r['tok']:>9} ratio={hat/r['tok']:.2f}")
# also global-median in-sample for comparison + old quadratic at N=300
P = st.median([r["Pobs"] for r in runs]); D = st.median([r["D"] for r in runs]); om = st.median([r["out"]/r["N"] for r in runs])
rats = [ (P*r["N"]-D+om*r["N"])/r["tok"] for r in runs]
print(f"  in-sample global-median ratios: min={min(rats):.2f} max={max(rats):.2f}")
Nx = 300
quad = Nx * 44684 + 2332 * Nx * (Nx - 1) / 2
lin = P * Nx - D + om * Nx
print(f"  N=300 extrapolation: old quadratic input={quad/1e6:.1f}M ; new saturating={lin/1e6:.1f}M (x{quad/lin:.1f} apart)")

# ---------- [R5] latency law without shared divisor ----------
print()
print("[R5] latency: joint fit apiSecTotal = a*N + b*outTokTotal (no ratio, no shared divisor)")
X = [(r["N"], r["out"]) for r in runs]; Y = [r["o"]["apiDurationHours"] * 3600 for r in runs]
sxx = sum(x[0]*x[0] for x in X); sxy_ = sum(x[0]*x[1] for x in X); syy = sum(x[1]*x[1] for x in X)
b1 = sum(x[0]*y for x, y in zip(X, Y)); b2 = sum(x[1]*y for x, y in zip(X, Y))
det = sxx*syy - sxy_*sxy_
a = (b1*syy - b2*sxy_)/det; b = (b2*sxx - b1*sxy_)/det
pred = [a*x[0] + b*x[1] for x in X]
ss_res = sum((y-p)**2 for y, p in zip(Y, pred)); ss_tot = sum((y-st.mean(Y))**2 for y in Y)
print(f"  a={a:.2f} s/request, b={b:.5f} s/outTok (=> {1/b:.0f} tok/s), R2={1-ss_res/ss_tot:.3f}")
print(f"  vs per-run-ratio fit round 1: a=1.87, b=0.00860 (116 tok/s)")
print(f"  worst run residual: {max(abs(y-p) for y,p in zip(Y,pred)):.1f} s of {min(Y):.0f}-{max(Y):.0f} s totals")

# ---------- [R6] evaluator ratios recheck ----------
print()
print("[R6] evaluator ratios (A5): tokens and cost, medians across 14")
tr = sorted(r["o"]["evaluatorTokens"] / r["tok"] for r in runs)
cr = sorted(r["o"]["evaluatorCostUsd"] / r["o"]["implementationCostUsd"] for r in runs)
print(f"  token ratio median={st.median(tr):.3f}  cost ratio median={st.median(cr):.3f}")
print(f"  cost ratios sorted: {[round(x,3) for x in cr]}")

# ---------- [R7] eligible-only Sec-4 restatement ----------
print()
print("[R7] eligible-only N_req by task (A3)")
med = {}
for o in obs:
    if o["confirmatoryEligible"]:
        med.setdefault(o["taskId"], []).append(o["implementerApiRequests"])
for t, v in med.items():
    print(f"  {t:<38} eligible n={len(v)} N={sorted(v)} median={st.median(v)}")

# ---------- [R8] refit cost identity on v2 columns ----------
print()
print("[R8] cost identity refit on corpus-v2 columns (was raw-rollup-based in round 1)")
X = [(o["uncachedInputTokens"], o["cacheCreationTokens"], o["cacheReadTokens"], o["outputTokens"]) for o in obs]
y = [o["implementationCostUsd"] for o in obs]
k = 4
A = [[sum(X[i][p]*X[i][q] for i in range(len(X))) for q in range(k)] for p in range(k)]
Bv = [sum(X[i][p]*y[i] for i in range(len(X))) for p in range(k)]
for c in range(k):
    piv = max(range(c, k), key=lambda r_: abs(A[r_][c])); A[c], A[piv] = A[piv], A[c]; Bv[c], Bv[piv] = Bv[piv], Bv[c]
    for r_ in range(c+1, k):
        f = A[r_][c]/A[c][c]
        for cc in range(c, k): A[r_][cc] -= f*A[c][cc]
        Bv[r_] -= f*Bv[c]
beta = [0.0]*k
for r_ in range(k-1, -1, -1):
    beta[r_] = (Bv[r_] - sum(A[r_][c]*beta[c] for c in range(r_+1, k)))/A[r_][r_]
resid = [y[i] - sum(X[i][j]*beta[j] for j in range(k)) for i in range(len(y))]
print(f"  implied $/Mtok (unc, cc, cr, out): {[round(b*1e6, 3) for b in beta]}  max|resid|={max(abs(e) for e in resid):.5f}")
