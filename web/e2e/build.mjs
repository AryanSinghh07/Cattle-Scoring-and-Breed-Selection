// Builds the site for the end-to-end tests: Supabase and the API point at the
// fake hosts that e2e/fake-backend.ts answers. Values set here win over any
// local .env.local, so real keys are never used by the tests.
import { spawnSync } from "node:child_process";

const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: "http://supabase.e2e.test",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_e2e_not_a_real_key",
  NEXT_PUBLIC_API_URL: "http://api.e2e.test",
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: "",
};

const r = spawnSync("npx", ["next", "build"], { stdio: "inherit", env, shell: process.platform === "win32" });
process.exit(r.status ?? 1);
