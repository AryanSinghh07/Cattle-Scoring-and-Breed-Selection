/**
 * A stand-in for Supabase (auth + PostgREST) and the Gopalan API, served from
 * inside the browser test with page.route(). No network, no secrets, no real
 * data: each test gets its own empty "database".
 *
 * The site is built with NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_API_URL
 * pointing at the fake hosts below (see playwright.config.ts).
 */
import fs from "node:fs";
import path from "node:path";
import type { Page, Route } from "@playwright/test";

// Real API answers for public/images/example-cow.jpg, recorded from the local API.
const fixture = (name: string) => JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", name), "utf8"));
const analyzeFixture = fixture("analyze.json");
const recomputeFixture = fixture("recompute.json");

export const SUPABASE_URL = "http://supabase.e2e.test";
export const API_URL = "http://api.e2e.test";
export const TEST_USER = { id: "00000000-0000-4000-8000-0000000000e2", email: "farmer@e2e.test", password: "e2e-password" };

type Row = Record<string, unknown>;
const now = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();
const b64url = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
/** a 1x1 PNG, served for signed photo links */
const PNG_1PX = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET,POST,PATCH,PUT,DELETE,HEAD,OPTIONS",
  "access-control-expose-headers": "content-range",
};

export class FakeBackend {
  tables: Record<string, Row[]> = {
    profiles: [{ id: TEST_USER.id, full_name: "E2E Farmer", phone: null, language: "en", role: "farmer" }],
    animals: [],
    analyses: [],
    reminders: [],
    reminder_log: [],
    tickets: [],
    ticket_messages: [],
    push_subscriptions: [],
    feed_prices: [],
    feed_plans: [],
  };
  /** every request the site made, for assertions */
  calls: string[] = [];
  /** uploaded files: "<bucket>/<path>" (#99) */
  files: string[] = [];
  /** password-reset emails asked for, and account changes (password/email) sent (#101) */
  recoveries: string[] = [];
  authUpdates: Row[] = [];

  constructor() {
    this.tables.animals.push({
      id: "00000000-0000-4000-8000-00000000a001", owner_id: TEST_USER.id, species: "cow", name: "Gauri", tag_id: "E2E-1",
      breed_slug: "gir", sex: "female", birth_date: null, notes: null, created_at: now(), updated_at: now(),
    });
  }

  async install(page: Page) {
    await page.route(`${SUPABASE_URL}/**`, (route) => this.supabase(route));
    await page.route(`${API_URL}/**`, (route) => this.api(route));
  }

  // ---------------------------------------------------------------------------

  private json(route: Route, body: unknown, status = 200, headers: Record<string, string> = {}) {
    return route.fulfill({ status, headers: { ...CORS, "content-type": "application/json", ...headers }, body: body === undefined ? "" : JSON.stringify(body) });
  }

  /** The address part of the link in a password-reset email (Supabase's implicit flow). */
  recoveryHash() {
    const s = this.session();
    return `#access_token=${s.access_token}&expires_at=${s.expires_at}&expires_in=3600&refresh_token=${s.refresh_token}&token_type=bearer&type=recovery`;
  }

  private session() {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const user = {
      id: TEST_USER.id, aud: "authenticated", role: "authenticated", email: TEST_USER.email,
      app_metadata: { provider: "email" }, user_metadata: { full_name: "E2E Farmer" }, created_at: now(),
    };
    const access_token = `${b64url({ alg: "HS256", typ: "JWT" })}.${b64url({ sub: user.id, role: "authenticated", aud: "authenticated", email: user.email, exp })}.e2e`;
    return { access_token, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: "e2e-refresh", user };
  }

  private async supabase(route: Route) {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();
    this.calls.push(`${method} ${url.pathname}${url.search}`);
    if (method === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });

    // --- auth ---
    if (url.pathname === "/auth/v1/token") {
      const body = req.postDataJSON() ?? {};
      if (url.searchParams.get("grant_type") === "password" && (body.email !== TEST_USER.email || body.password !== TEST_USER.password)) {
        return this.json(route, { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" }, 400);
      }
      return this.json(route, this.session());
    }
    if (url.pathname === "/auth/v1/user") {
      if (method === "PUT") {
        const body = req.postDataJSON() ?? {};
        this.authUpdates.push(body);
        const user = this.session().user;
        return this.json(route, body.email ? { ...user, new_email: body.email } : user);
      }
      return this.json(route, this.session().user);
    }
    if (url.pathname === "/auth/v1/recover") {
      this.recoveries.push(String((req.postDataJSON() ?? {}).email));
      return this.json(route, {});
    }
    if (url.pathname === "/auth/v1/logout") return route.fulfill({ status: 204, headers: CORS });
    if (url.pathname.startsWith("/auth/")) return this.json(route, {});

    // --- Storage (#99) ---
    if (url.pathname.startsWith("/storage/v1/")) return this.storage(route, url.pathname.slice("/storage/v1".length), method);

    // --- PostgREST ---
    const m = url.pathname.match(/^\/rest\/v1\/(rpc\/)?([a-z_]+)$/);
    if (!m) return this.json(route, { message: "not found" }, 404);
    if (m[1]) return this.rpc(route, m[2], req.postDataJSON() ?? {});

    const table = m[2];
    const rows = (this.tables[table] ??= []);
    const wantsObject = (req.headers()["accept"] ?? "").includes("vnd.pgrst.object");
    const match = (r: Row) => [...url.searchParams].every(([k, v]) => {
      if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(k)) return true;
      const [op, ...rest] = v.split(".");
      const val = rest.join(".");
      if (op === "eq") return String(r[k]) === val;
      if (op === "is") return val === "null" ? r[k] == null : String(r[k]) === val;
      if (op === "in") return val.replace(/^\(|\)$/g, "").split(",").includes(String(r[k]));
      if (op === "like") return new RegExp(`^${val.replace(/\*/g, ".*")}$`).test(String(r[k]));
      return true;
    });
    const reply = (list: Row[]) => {
      if (method === "HEAD") return route.fulfill({ status: 200, headers: { ...CORS, "content-range": `*/${list.length}` } });
      if (wantsObject) {
        if (list.length !== 1) return this.json(route, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: `The result contains ${list.length} rows` }, 406);
        return this.json(route, list[0]);
      }
      return this.json(route, list, 200, { "content-range": `0-${Math.max(list.length - 1, 0)}/${list.length}` });
    };

    if (method === "GET" || method === "HEAD") {
      let list = rows.filter(match);
      const order = url.searchParams.get("order");
      if (order) {
        const [col, dir] = order.split(".");
        list = [...list].sort((a, b) => String(a[col]).localeCompare(String(b[col])) * (dir === "desc" ? -1 : 1));
      }
      return reply(list);
    }
    if (method === "POST") {
      const body = req.postDataJSON();
      const added = (Array.isArray(body) ? body : [body]).map((r: Row) => this.defaults(table, r));
      rows.push(...added);
      return reply(added);
    }
    if (method === "PATCH") {
      const patch = req.postDataJSON() ?? {};
      // like the unique index on profiles.username (#100)
      if (table === "profiles" && patch.username && rows.some((r) => r.username === patch.username && !match(r))) {
        return this.json(route, { code: "23505", message: "duplicate key value violates unique constraint \"profiles_username_key\"" }, 409);
      }
      const changed = rows.filter(match);
      for (const r of changed) Object.assign(r, req.postDataJSON(), { updated_at: now() });
      return reply(changed);
    }
    if (method === "DELETE") {
      const gone = rows.filter(match);
      this.tables[table] = rows.filter((r) => !gone.includes(r));
      return reply(gone);
    }
    return this.json(route, { message: "unsupported" }, 405);
  }

  private defaults(table: string, r: Row): Row {
    const base = { id: uuid(), owner_id: TEST_USER.id, created_at: now(), updated_at: now(), ...r };
    if (table === "ticket_messages") return { from_staff: false, attachments: [], ...base };
    if (table === "reminders") return { done_at: null, last_done_at: null, notes: null, alarm_minutes: 0, repeat_days: null, animal_id: null, ...base };
    return base;
  }

  private storage(route: Route, p: string, method: string) {
    const body = () => route.request().postDataJSON() ?? {};
    let m = p.match(/^\/object\/sign\/([^/]+)$/);
    if (m && method === "POST") {
      const bucket = m[1];
      return this.json(route, (body().paths as string[]).map((path) => ({
        path, error: this.files.includes(`${bucket}/${path}`) ? null : "not found",
        signedURL: `/object/sign/${bucket}/${path}?token=e2e`,
      })));
    }
    if (p.startsWith("/object/sign/") && method === "GET") {
      return route.fulfill({ status: 200, headers: { ...CORS, "content-type": "image/png" }, body: Buffer.from(PNG_1PX, "base64") });
    }
    m = p.match(/^\/object\/([^/]+)\/(.+)$/);
    if (m && method === "POST") {
      const key = `${m[1]}/${decodeURIComponent(m[2])}`;
      this.files.push(key);
      return this.json(route, { Key: key, Id: uuid() });
    }
    m = p.match(/^\/object\/([^/]+)$/);
    if (m && method === "DELETE") {
      const gone = (body().prefixes as string[]).map((x) => `${m![1]}/${x}`);
      this.files = this.files.filter((f) => !gone.includes(f));
      return this.json(route, []);
    }
    return this.json(route, { message: `fake storage has no ${method} ${p}` }, 404);
  }

  private rpc(route: Route, fn: string, args: Row) {
    if (fn === "create_ticket") {
      const id = uuid();
      this.tables.tickets.push({
        id, owner_id: TEST_USER.id, category: args.p_category, subject: String(args.p_subject).trim(), analysis_id: args.p_analysis_id ?? null,
        status: "open", user_unread: false, sent_to_review_at: null, last_message_at: now(), created_at: now(),
      });
      this.tables.ticket_messages.push({
        id: uuid(), ticket_id: id, from_staff: false, body: String(args.p_body).trim(), attachments: args.p_attachments ?? [], created_at: now(),
      });
      return this.json(route, id);
    }
    if (fn === "save_push_subscription") return route.fulfill({ status: 204, headers: CORS });
    // #102: same as supabase/migrations/20261207000000_account_deletion.sql (asking again keeps the first date)
    if (fn === "request_account_deletion") {
      const me = this.tables.profiles[0];
      me.deletion_requested_at ??= now();
      return this.json(route, me.deletion_requested_at);
    }
    if (fn === "cancel_account_deletion") {
      this.tables.profiles[0].deletion_requested_at = null;
      return route.fulfill({ status: 204, headers: CORS });
    }
    if (fn === "complete_reminder") {
      // same rules as supabase/migrations/20261204000000_reminder_log.sql
      const r = this.tables.reminders.find((x) => x.id === args.p_id && !x.done_at);
      if (!r) return this.json(route, { code: "P0002", message: "reminder not found or already done" }, 400);
      const at = now();
      const log = {
        id: uuid(), owner_id: TEST_USER.id, reminder_id: r.id, animal_id: r.animal_id, kind: r.kind, title: r.title,
        due_at: r.due_at, done_at: at, prev_last_done_at: r.last_done_at,
      };
      this.tables.reminder_log.push(log);
      if (r.repeat === "none") Object.assign(r, { done_at: at, updated_at: at });
      else Object.assign(r, { due_at: args.p_next_due, last_done_at: at, updated_at: at });
      return this.json(route, { reminder: r, log_id: log.id });
    }
    if (fn === "undo_reminder_done") {
      const log = this.tables.reminder_log.find((x) => x.id === args.p_log_id);
      const r = log && this.tables.reminders.find((x) => x.id === log.reminder_id);
      if (!log || !r) return this.json(route, { code: "P0002", message: "nothing to undo" }, 400);
      Object.assign(r, { due_at: log.due_at, done_at: null, last_done_at: log.prev_last_done_at, updated_at: now() });
      this.tables.reminder_log = this.tables.reminder_log.filter((x) => x !== log);
      return this.json(route, r);
    }
    return this.json(route, { message: `unknown function ${fn}` }, 404);
  }

  /** a reply from the team, as an admin would send it */
  staffReply(ticketId: string, body: string) {
    const t = this.tables.tickets.find((x) => x.id === ticketId);
    if (!t) throw new Error("no such ticket");
    const at = now();
    this.tables.ticket_messages.push({ id: uuid(), ticket_id: ticketId, from_staff: true, body, attachments: [], created_at: at });
    Object.assign(t, { status: "answered", user_unread: true, last_message_at: at });
  }

  // ---------------------------------------------------------------------------

  private async api(route: Route) {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();
    this.calls.push(`${method} API ${url.pathname}`);
    if (method === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const path = url.pathname;

    if (path === "/health") return this.json(route, { status: "ok", version: "e2e", models: {} });
    if (path === "/analyze" && method === "POST") return this.json(route, analyzeFixture);
    if (path === "/recompute" && method === "POST") return this.json(route, recomputeFixture);
    if (path === "/animals" && method === "GET") return this.json(route, this.tables.animals);
    // the user's recent analyses, newest first (api/app/records.py)
    if (path === "/analyses" && method === "GET") return this.json(route, [...this.tables.analyses].reverse());
    if (path === "/analyses" && method === "POST") {
      // multipart: the "data" field holds the JSON
      const raw = req.postData() ?? "";
      const data = JSON.parse(raw.match(/name="data"\r\n\r\n([\s\S]*?)\r\n--/)?.[1] ?? "{}");
      const a = {
        id: uuid(), owner_id: TEST_USER.id, animal_id: data.animal_id ?? null, created_at: now(),
        bcs_score: analyzeFixture.bcs?.score ?? null, bcs_confidence: analyzeFixture.bcs?.confidence ?? null,
        breed_slug: data.breed?.breed ?? null, breed_confidence: data.breed?.confidence ?? null, breed_unsure: false,
        measurements: analyzeFixture.measurements, photo_consent: !!data.photo_consent, photos: {}, photo_urls: {},
        points: data.points ?? {}, bcs: analyzeFixture.bcs, breed: data.breed ?? null, model_versions: {},
      };
      this.tables.analyses.push(a);
      return this.json(route, { analysis: a, warnings: [] }, 201);
    }
    const one = path.match(/^\/analyses\/([0-9a-f-]+)$/);
    if (one) {
      const a = this.tables.analyses.find((x) => x.id === one[1]);
      return a ? this.json(route, a) : this.json(route, { error: "not_found", message: "Analysis not found" }, 404);
    }
    const history = path.match(/^\/animals\/([0-9a-f-]+)\/analyses$/);
    if (history) return this.json(route, this.tables.analyses.filter((x) => x.animal_id === history[1]));
    const animal = path.match(/^\/animals\/([0-9a-f-]+)$/);
    if (animal) return this.json(route, this.tables.animals.find((x) => x.id === animal[1]) ?? null);
    return this.json(route, { error: "not_found", message: `fake API has no ${method} ${path}` }, 404);
  }
}
