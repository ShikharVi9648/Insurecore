"use client";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
type User = { id: string; email: string; name: string; role: string };
type Row = Record<string, any>;
type Panel =
  "overview" | "quotes" | "policies" | "claims" | "analytics" | "admin";
const roleLabel: Record<string, string> = {
  policyholder: "Policyholder",
  insurance_agent: "Insurance agent",
  underwriter: "Underwriter",
  claims_officer: "Claims officer",
  finance_officer: "Finance officer",
  administrator: "Administrator",
};
const money = (value: unknown) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

export default function Home() {
  const [token, setToken] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [panel, setPanel] = useState<Panel>("overview");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [products, setProducts] = useState<Row[]>([]);
  const [quotes, setQuotes] = useState<Row[]>([]);
  const [policies, setPolicies] = useState<Row[]>([]);
  const [claims, setClaims] = useState<Row[]>([]);
  const [summary, setSummary] = useState<Row | null>(null);
  const [analytics, setAnalytics] = useState<Row | null>(null);
  const [email, setEmail] = useState("policyholder@insurecore.test");
  const [password, setPassword] = useState("DemoPolicyholder!26");
  const [productId, setProductId] = useState("");
  const [partyId, setPartyId] = useState("");
  const [risk, setRisk] = useState("1");
  const [claimPolicy, setClaimPolicy] = useState("");
  const [incident, setIncident] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [description, setDescription] = useState(
    "Synthetic water damage incident for assessment walkthrough.",
  );
  const [amount, setAmount] = useState("1200");
  const request = useCallback(
    async (path: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (token) headers.set("Authorization", `Bearer ${token}`);
      if (init.body && !(init.body instanceof FormData))
        headers.set("Content-Type", "application/json");
      const response = await fetch(`${API}${path}`, { ...init, headers });
      const body = await response
        .json()
        .catch(() => ({ error: "Unexpected server response" }));
      if (!response.ok)
        throw new Error(body.error || `Request failed (${response.status})`);
      return body;
    },
    [token],
  );
  const refresh = useCallback(async () => {
    if (!token) return;
    setError("");
    try {
      const [p, q, po, c] = await Promise.all([
        request("/api/products"),
        request("/api/quotes"),
        request("/api/policies"),
        request("/api/claims"),
      ]);
      setProducts(p.data);
      setQuotes(q.data);
      setPolicies(po.data);
      setClaims(c.data);
      if (
        user &&
        [
          "administrator",
          "claims_officer",
          "underwriter",
          "finance_officer",
        ].includes(user.role)
      ) {
        const a = await request("/api/admin/summary");
        setSummary(a.data);
        if (
          ["administrator", "claims_officer", "underwriter"].includes(user.role)
        )
          setAnalytics(await request("/api/analytics/summary"));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not refresh data");
    }
  }, [token, user, request]);
  useEffect(() => {
    const saved = sessionStorage.getItem("insurecore-token");
    const savedUser = sessionStorage.getItem("insurecore-user");
    if (saved && savedUser) {
      setToken(saved);
      setUser(JSON.parse(savedUser));
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => {
    if (!productId && products[0]) setProductId(products[0].id);
    if (!claimPolicy && policies[0]) setClaimPolicy(policies[0].id);
  }, [products, policies, productId, claimPolicy]);
  const counts = useMemo(
    () => ({
      active: policies.filter((x) => x.status === "active").length,
      open: claims.filter((x) =>
        ["submitted", "under_review", "appealed"].includes(x.status),
      ).length,
      settled: claims.filter((x) => x.status === "settled").length,
    }),
    [policies, claims],
  );
  async function login(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error || "Sign-in failed");
      sessionStorage.setItem("insurecore-token", body.accessToken);
      sessionStorage.setItem("insurecore-user", JSON.stringify(body.user));
      setToken(body.accessToken);
      setUser(body.user);
      setSuccess("Signed in. Your demo session expires in 30 minutes.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed");
    } finally {
      setBusy(false);
    }
  }
  function logout() {
    sessionStorage.clear();
    setToken("");
    setUser(null);
    setSummary(null);
    setAnalytics(null);
    setSuccess("");
  }
  async function action(fn: () => Promise<void>, message: string) {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await fn();
      setSuccess(message);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }
  async function createQuote(e: FormEvent) {
    e.preventDefault();
    await action(async () => {
      const body: any = { productId, riskFactor: Number(risk) };
      if (user?.role !== "policyholder" && partyId) body.partyId = partyId;
      await request("/api/quotes", {
        method: "POST",
        body: JSON.stringify(body),
      });
      await refresh();
    }, "Quote calculated with a versioned synthetic rule.");
  }
  async function issue(quote: Row) {
    await action(async () => {
      await request("/api/policies/issue", {
        method: "POST",
        body: JSON.stringify({
          quoteId: quote.id,
          startDate: new Date().toISOString().slice(0, 10),
        }),
      });
      await refresh();
    }, "Policy issued successfully.");
  }
  async function submitClaim(e: FormEvent) {
    e.preventDefault();
    await action(async () => {
      await request("/api/claims", {
        method: "POST",
        body: JSON.stringify({
          policyId: claimPolicy,
          incidentDate: incident,
          description,
          requestedAmount: Number(amount),
          idempotencyKey: crypto.randomUUID(),
        }),
      });
      await refresh();
    }, "Claim submitted for review.");
  }
  async function transition(claim: Row, actionName: string) {
    const reason = window.prompt(
      `Reason for ${actionName}:`,
      "Reviewed synthetic assessment evidence",
    );
    if (!reason) return;
    const amt =
      actionName === "settle"
        ? Number(
            window.prompt(
              "Synthetic settlement amount:",
              String(claim.requested_amount),
            ) || 0,
          )
        : undefined;
    await action(async () => {
      await request(`/api/claims/${claim.id}/transition`, {
        method: "POST",
        body: JSON.stringify({
          action: actionName,
          reason,
          amount: amt,
          expectedVersion: claim.version,
          idempotencyKey:
            actionName === "settle" ? `settle-${claim.id}` : undefined,
        }),
      });
      await refresh();
    }, `Claim ${actionName} action recorded.`);
  }
  async function upload(claim: Row, file: File) {
    await action(async () => {
      const form = new FormData();
      form.append("file", file);
      await request(`/api/claims/${claim.id}/documents`, {
        method: "POST",
        body: form,
      });
    }, "Document uploaded to the local sandbox.");
  }
  if (!user)
    return (
      <main className="min-h-screen grid lg:grid-cols-[1fr_1.1fr]">
        <section className="bg-ink text-white p-10 lg:p-16 flex flex-col justify-between min-h-[38vh]">
          <div>
            <div className="text-xs uppercase tracking-[.22em] text-teal-200">
              InsureCore · Learning environment
            </div>
            <h1 className="mt-16 max-w-xl text-5xl leading-[1.08] font-semibold">
              Insurance operations, made easier to understand.
            </h1>
            <p className="mt-6 max-w-lg text-slate-300 leading-7">
              A practical platform for quotes, policies, claims, evidence, and
              auditable decisions.
            </p>
          </div>
          <div className="mt-16 text-xs text-slate-400">
            Synthetic data only · Sandbox integrations · Educational use
          </div>
        </section>
        <section className="p-6 md:p-12 flex items-center justify-center">
          <form
            onSubmit={login}
            className="panel p-8 w-full max-w-md space-y-5"
          >
            <div>
              <div className="text-sm text-brand font-bold">Welcome back</div>
              <h2 className="text-2xl font-semibold mt-1">
                Sign in to your workspace
              </h2>
              <p className="text-sm text-muted mt-2">
                Select a demo role from the development guide.
              </p>
            </div>
            {error && (
              <div role="alert" className="error">
                {error}
              </div>
            )}
            <div className="field">
              <label htmlFor="email">Demo email</label>
              <input
                id="email"
                className="control"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                className="control"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button className="btn w-full" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
            <div className="notice">
              Local demo only. Demo credentials are intentionally synthetic;
              never reuse them.
            </div>
          </form>
        </section>
      </main>
    );
  const tabs: Panel[] = [
    "overview",
    "quotes",
    "policies",
    "claims",
    "analytics",
    "admin",
  ];
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[238px_1fr]">
      <aside className="bg-ink text-white p-5 lg:min-h-screen">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-teal-600 grid place-items-center font-bold">
            IC
          </div>
          <div>
            <div className="font-semibold">InsureCore</div>
            <div className="text-[10px] tracking-widest text-slate-400 uppercase">
              Operations
            </div>
          </div>
        </div>
        <div className="mt-10 text-[10px] tracking-[.18em] uppercase text-slate-500 px-3">
          Workspace
        </div>
        <nav
          className="mt-3 grid grid-cols-3 gap-1 lg:grid-cols-1"
          aria-label="Main navigation"
        >
          {tabs.map((x, i) => (
            <button
              key={x}
              onClick={() => setPanel(x)}
              className={`sidebar-link ${panel === x ? "active" : ""} ${(x === "analytics" && !["administrator", "claims_officer", "underwriter"].includes(user.role)) || (x === "admin" && !["administrator", "claims_officer", "underwriter", "finance_officer"].includes(user.role)) ? "hidden" : ""}`}
            >
              <span className="w-7 text-slate-400">
                {["◫", "＋", "▤", "⌁", "◌", "⚙"][i]}
              </span>
              {x[0].toUpperCase() + x.slice(1)}
            </button>
          ))}
        </nav>
        <div className="hidden lg:block mt-12 rounded-xl bg-white/5 p-4">
          <div className="text-xs text-teal-200 font-semibold">
            Safe sandbox
          </div>
          <div className="text-xs text-slate-400 mt-2 leading-5">
            All customers, claims, and payments here are synthetic. Integrations
            are mocked.
          </div>
        </div>
        <div className="mt-4 lg:mt-24 flex items-center justify-between border-t border-white/10 pt-4">
          <div className="min-w-0">
            <div className="text-xs truncate">{user.name}</div>
            <div className="text-[10px] text-slate-400">
              {roleLabel[user.role]}
            </div>
          </div>
          <button
            className="text-xs text-slate-400 hover:text-white"
            onClick={logout}
          >
            Sign out
          </button>
        </div>
      </aside>
      <main className="p-5 md:p-9 max-w-[1440px] w-full mx-auto">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <div className="text-xs uppercase tracking-[.16em] text-muted">
              Learning environment / {panel}
            </div>
            <h1 className="text-3xl font-semibold mt-2">
              {panel === "overview"
                ? "Good morning"
                : panel === "admin"
                  ? "Operations overview"
                  : panel === "analytics"
                    ? "Claims analytics"
                    : panel[0].toUpperCase() + panel.slice(1)}
              , {user.name.split(" ")[1] || user.name}
            </h1>
            <p className="text-sm text-muted mt-2">
              A clear view of your insurance work, with a complete decision
              trail.
            </p>
          </div>
          <button
            onClick={() => void refresh()}
            className="btn-soft self-start md:self-auto"
          >
            ↻ Refresh data
          </button>
        </header>
        {error && (
          <div role="alert" className="error mb-5">
            {error}
          </div>
        )}
        {success && (
          <div
            role="status"
            className="mb-5 rounded-xl bg-emerald-50 text-emerald-800 px-4 py-3 text-sm"
          >
            {success}
          </div>
        )}
        {panel === "overview" && (
          <>
            <section className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <Metric
                label="Active policies"
                value={counts.active}
                detail="Current synthetic coverage"
                icon="▤"
              />
              <Metric
                label="Open claims"
                value={counts.open}
                detail="Awaiting the next step"
                icon="⌁"
              />
              <Metric
                label="Settled claims"
                value={counts.settled}
                detail="Sandbox payment outcomes"
                icon="✓"
              />
              <Metric
                label="Your role"
                value={roleLabel[user.role]}
                detail="Server-side permission checked"
                icon="◉"
              />
            </section>
            <div className="grid xl:grid-cols-[1.2fr_.8fr] gap-5 mt-5">
              <section className="panel p-5">
                <Title
                  title="Recent claims"
                  subtitle="Latest activity across the authorized account scope"
                />
                <ClaimTable rows={claims.slice(0, 5)} />
                <button
                  className="btn-soft mt-4"
                  onClick={() => setPanel("claims")}
                >
                  Open claims workspace →
                </button>
              </section>
              <section className="panel p-5">
                <Title
                  title="Quick actions"
                  subtitle="Common tasks for your role"
                />
                <div className="grid gap-3">
                  {[
                    "policyholder",
                    "insurance_agent",
                    "administrator",
                  ].includes(user.role) && (
                    <Quick
                      title="Create a quote"
                      text="Start with product and synthetic risk inputs."
                      onClick={() => setPanel("quotes")}
                    />
                  )}
                  <Quick
                    title="Submit a claim"
                    text="Check active policy coverage and add evidence."
                    onClick={() => setPanel("claims")}
                  />
                  {["administrator", "claims_officer", "underwriter"].includes(
                    user.role,
                  ) && (
                    <Quick
                      title="Review analytics"
                      text="Descriptive indicators from synthetic records."
                      onClick={() => setPanel("analytics")}
                    />
                  )}
                </div>
                <div className="notice mt-5">
                  Rule-based premium outputs are educational demonstrations, not
                  real underwriting decisions.
                </div>
              </section>
            </div>
          </>
        )}
        {panel === "quotes" && (
          <div className="grid xl:grid-cols-[.8fr_1.2fr] gap-5">
            <section className="panel p-5">
              <Title
                title="Build a quote"
                subtitle="The versioned Python service calculates a reproducible synthetic premium."
              />
              <form className="grid gap-4 mt-5" onSubmit={createQuote}>
                <div className="field">
                  <label htmlFor="product">Insurance product</label>
                  <select
                    id="product"
                    className="control"
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    required
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · limit {money(p.coverage_limit)}
                      </option>
                    ))}
                  </select>
                </div>
                {user.role !== "policyholder" && (
                  <div className="field">
                    <label htmlFor="party">Insured party ID (optional)</label>
                    <input
                      id="party"
                      className="control"
                      placeholder="Use your assigned synthetic party"
                      value={partyId}
                      onChange={(e) => setPartyId(e.target.value)}
                    />
                    <span className="text-xs text-muted">
                      For a quote on another demo customer, provide its UUID.
                    </span>
                  </div>
                )}
                <div className="field">
                  <label htmlFor="risk">Synthetic risk factor (0.1–10)</label>
                  <input
                    id="risk"
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="10"
                    className="control"
                    value={risk}
                    onChange={(e) => setRisk(e.target.value)}
                  />
                </div>
                <button className="btn" disabled={busy || !products.length}>
                  Calculate quote
                </button>
              </form>
            </section>
            <section className="panel p-5">
              <Title
                title="Recent quotes"
                subtitle="A quote may be issued once before it expires."
              />
              <div className="table-wrap mt-4">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Annual premium</th>
                      <th>Rule</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {quotes.map((q) => (
                      <tr key={q.id}>
                        <td>
                          {q.product_name ||
                            products.find((x) => x.id === q.product_id)?.name}
                        </td>
                        <td>{money(q.annual_premium)}</td>
                        <td>{q.rule_version}</td>
                        <td>
                          <span className="pill">{q.status}</span>
                        </td>
                        <td>
                          {q.status === "quoted" && (
                            <button
                              className="btn-soft"
                              onClick={() => void issue(q)}
                            >
                              Issue
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!quotes.length && (
                  <Empty text="No quotes yet. Create a synthetic quote to get started." />
                )}
              </div>
            </section>
          </div>
        )}
        {panel === "policies" && (
          <section className="panel p-5">
            <Title
              title="Policies"
              subtitle="Policy records and effective coverage windows visible to your role."
            />
            <div className="table-wrap mt-4">
              <table>
                <thead>
                  <tr>
                    <th>Policy</th>
                    <th>Product</th>
                    <th>Status</th>
                    <th>Effective</th>
                    <th>Limit</th>
                    <th>Premium</th>
                  </tr>
                </thead>
                <tbody>
                  {policies.map((p) => (
                    <tr key={p.id}>
                      <td className="font-semibold">{p.policy_number}</td>
                      <td>{p.product_name}</td>
                      <td>
                        <span className="pill">{p.status}</span>
                      </td>
                      <td>
                        {String(p.start_date).slice(0, 10)} →{" "}
                        {String(p.end_date).slice(0, 10)}
                      </td>
                      <td>{money(p.coverage_limit)}</td>
                      <td>{money(p.annual_premium)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!policies.length && (
                <Empty text="No policies are visible for this account." />
              )}
            </div>
          </section>
        )}
        {panel === "claims" && (
          <div className="grid xl:grid-cols-[.75fr_1.25fr] gap-5">
            <section className="panel p-5">
              <Title
                title="Submit a claim"
                subtitle="Coverage, dates, and amounts are checked by the API."
              />
              <form onSubmit={submitClaim} className="grid gap-3 mt-5">
                <div className="field">
                  <label htmlFor="claimPolicy">Active policy</label>
                  <select
                    id="claimPolicy"
                    className="control"
                    value={claimPolicy}
                    onChange={(e) => setClaimPolicy(e.target.value)}
                    required
                  >
                    {policies
                      .filter((x) => x.status === "active")
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.policy_number} · {p.product_name}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="incident">Incident date</label>
                  <input
                    id="incident"
                    type="date"
                    className="control"
                    value={incident}
                    onChange={(e) => setIncident(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="amount">Requested amount (USD)</label>
                  <input
                    id="amount"
                    type="number"
                    min="1"
                    step="0.01"
                    className="control"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="description">Incident description</label>
                  <textarea
                    id="description"
                    rows={3}
                    minLength={10}
                    className="control"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                  />
                </div>
                <button className="btn" disabled={busy || !claimPolicy}>
                  Submit claim
                </button>
              </form>
              <div className="notice mt-4">
                Use only synthetic incidents. Uploads allow PDF, PNG, or JPEG
                files up to 10 MB in local storage.
              </div>
            </section>
            <section className="panel p-5">
              <Title
                title="Claims work queue"
                subtitle="Actions are available only to roles authorized by the API."
              />
              <div className="grid gap-3 mt-4">
                {claims.map((c) => (
                  <article
                    key={c.id}
                    className="rounded-xl border border-line p-4"
                  >
                    <div className="flex flex-wrap justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm">
                          {c.claim_number}{" "}
                          <span className="pill ml-1">{c.status}</span>
                        </div>
                        <div className="text-xs text-muted mt-1">
                          Policy{" "}
                          {c.policy_number ||
                            policies.find((p) => p.id === c.policy_id)
                              ?.policy_number}{" "}
                          · {String(c.incident_date).slice(0, 10)} ·{" "}
                          {money(c.requested_amount)}
                        </div>
                      </div>
                      <div className="text-xs text-muted">v{c.version}</div>
                    </div>
                    <p className="text-sm text-slate-600 mt-3">
                      {c.description}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {user.role === "policyholder" && (
                        <>
                          <label className="btn-soft cursor-pointer">
                            Upload evidence
                            <input
                              className="sr-only"
                              type="file"
                              accept="application/pdf,image/png,image/jpeg"
                              onChange={(e) =>
                                e.target.files?.[0] &&
                                void upload(c, e.target.files[0])
                              }
                            />
                          </label>
                          {c.status === "rejected" && (
                            <button
                              className="btn-soft"
                              onClick={() => void transition(c, "appeal")}
                            >
                              Appeal
                            </button>
                          )}
                        </>
                      )}
                      {user.role === "claims_officer" &&
                        c.status === "submitted" && (
                          <button
                            className="btn-soft"
                            onClick={() => void transition(c, "review")}
                          >
                            Start review
                          </button>
                        )}
                      {[
                        "claims_officer",
                        "underwriter",
                        "administrator",
                      ].includes(user.role) &&
                        c.status === "under_review" && (
                          <>
                            <button
                              className="btn-soft"
                              onClick={() => void transition(c, "approve")}
                            >
                              Approve
                            </button>
                            <button
                              className="btn-soft"
                              onClick={() => void transition(c, "reject")}
                            >
                              Reject
                            </button>
                          </>
                        )}
                      {user.role === "finance_officer" &&
                        c.status === "approved" && (
                          <button
                            className="btn-soft"
                            onClick={() => void transition(c, "settle")}
                          >
                            Sandbox settlement
                          </button>
                        )}
                    </div>
                  </article>
                ))}
                {!claims.length && (
                  <Empty text="No claims yet. Submit one against an active synthetic policy." />
                )}
              </div>
            </section>
          </div>
        )}
        {panel === "analytics" && (
          <section className="panel p-6">
            <Title
              title="Synthetic claim indicators"
              subtitle="Read-only descriptive aggregates. These indicators do not approve or price real claims."
            />
            {analytics ? (
              <>
                <div className="grid sm:grid-cols-3 gap-4 mt-5">
                  <Metric
                    label="Sample claims"
                    value={analytics.count}
                    detail="Fixed synthetic sample"
                    icon="⌁"
                  />
                  <Metric
                    label="Mean amount"
                    value={money(analytics.average_amount)}
                    detail="Descriptive only"
                    icon="$"
                  />
                  <Metric
                    label="Mean processing time"
                    value={`${analytics.average_processing_days} days`}
                    detail="Synthetic sample"
                    icon="◷"
                  />
                </div>
                <div className="mt-6">
                  <div className="text-sm font-semibold">Status counts</div>
                  <pre className="bg-slate-50 rounded-xl p-4 mt-2 text-xs overflow-auto">
                    {JSON.stringify(analytics.status_counts, null, 2)}
                  </pre>
                  <div className="notice mt-4">{analytics.warning}</div>
                </div>
              </>
            ) : (
              <Empty text="Analytics is available to claims, underwriting, and administrator roles." />
            )}
          </section>
        )}
        {panel === "admin" && (
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {summary && (
              <>
                <Metric
                  label="Active policies"
                  value={summary.active_policies}
                  detail="Current portfolio"
                  icon="▤"
                />
                <Metric
                  label="Open claims"
                  value={summary.open_claims}
                  detail="Review queue"
                  icon="⌁"
                />
                <Metric
                  label="Settled claims"
                  value={summary.settled_claims}
                  detail="Synthetic payments"
                  icon="✓"
                />
                <Metric
                  label="Settlement total"
                  value={money(summary.synthetic_settlements)}
                  detail="Sandbox only"
                  icon="$"
                />
              </>
            )}
          </div>
        )}
        <footer className="mt-8 pt-5 border-t border-line text-xs text-muted flex flex-wrap justify-between gap-2">
          <span>InsureCore · Education only · Synthetic records only</span>
          <span>
            Sessions expire in 30 minutes · Request IDs and decisions are
            auditable
          </span>
        </footer>
      </main>
    </div>
  );
}
function Metric({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: React.ReactNode;
  detail: string;
  icon: string;
}) {
  return (
    <div className="panel p-5">
      <div className="flex justify-between">
        <div className="text-xs text-muted">{label}</div>
        <span className="text-brand">{icon}</span>
      </div>
      <div className="text-2xl font-semibold mt-4">{value}</div>
      <div className="text-xs text-muted mt-2">{detail}</div>
    </div>
  );
}
function Title({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div>
      <h2 className="font-semibold text-lg">{title}</h2>
      <p className="text-xs text-muted mt-1">{subtitle}</p>
    </div>
  );
}
function Empty({ text }: { text: string }) {
  return <div className="py-9 text-center text-sm text-muted">{text}</div>;
}
function Quick({
  title,
  text,
  onClick,
}: {
  title: string;
  text: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="text-left rounded-xl border border-line p-4 hover:border-teal-300 hover:bg-teal-50/30"
    >
      <div className="font-semibold text-sm">
        {title} <span className="float-right text-brand">→</span>
      </div>
      <div className="text-xs text-muted mt-1">{text}</div>
    </button>
  );
}
function ClaimTable({ rows }: { rows: Row[] }) {
  return (
    <div className="table-wrap mt-4">
      <table>
        <thead>
          <tr>
            <th>Claim</th>
            <th>Policy</th>
            <th>Status</th>
            <th>Requested</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x.id}>
              <td className="font-semibold">{x.claim_number}</td>
              <td>{x.policy_number || "—"}</td>
              <td>
                <span className="pill">{x.status}</span>
              </td>
              <td>{money(x.requested_amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <Empty text="Your claims will appear here." />}
    </div>
  );
}
