import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { FIXTURE_FILE } from "./helpers.js";

// Resets the 7 synthetic approval-demo freelancers to a known state (development DB only).
export default async function globalSetup() {
  const serverDir = path.resolve(import.meta.dirname, "../../server");
  const res = spawnSync(process.execPath, ["src/db/resetApprovalDemoForE2e.js"], {
    cwd: serverDir,
    encoding: "utf8",
  });
  const match = (res.stdout || "").match(/E2E_FIXTURES:(\{.*\})/);
  if (res.status !== 0 || !match) {
    throw new Error(`Fixture reset failed: ${res.stderr || res.stdout}`.slice(0, 600));
  }
  fs.writeFileSync(FIXTURE_FILE, match[1]);
}
