import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { DatabaseSync } from "node:sqlite";

// Imported after the environment helper below is defined so every case controls
// the variables and working directory the resolver reads at call time.
import { databasePath } from "../lib/db";

const originalCwd = process.cwd();
const originalNavtally = process.env.NAVTALLY_DB_PATH;
const originalNorthstar = process.env.NORTHSTAR_DB_PATH;

function restoreEnvironment(): void {
  if (originalNavtally === undefined) delete process.env.NAVTALLY_DB_PATH;
  else process.env.NAVTALLY_DB_PATH = originalNavtally;
  if (originalNorthstar === undefined) delete process.env.NORTHSTAR_DB_PATH;
  else process.env.NORTHSTAR_DB_PATH = originalNorthstar;
  process.chdir(originalCwd);
}

/** Run `fn` in a fresh temp directory with a controlled environment. */
function withTempProject(
  env: { navtally?: string; northstar?: string },
  fn: (dir: string) => void,
): void {
  // realpath so the temp directory matches the canonical `process.cwd()` (macOS
  // reports /var but chdir resolves to /private/var).
  const dir = realpathSync(mkdtempSync(path.join(os.tmpdir(), "navtally-dbpath-")));
  if (env.navtally === undefined) delete process.env.NAVTALLY_DB_PATH;
  else process.env.NAVTALLY_DB_PATH = env.navtally;
  if (env.northstar === undefined) delete process.env.NORTHSTAR_DB_PATH;
  else process.env.NORTHSTAR_DB_PATH = env.northstar;

  try {
    process.chdir(dir);
    fn(dir);
  } finally {
    restoreEnvironment();
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Write a real, minimal SQLite database so compatibility is checked against a
 *  genuine file rather than an empty placeholder. */
function createSyntheticDatabase(filePath: string): void {
  mkdirSync(path.dirname(filePath), { recursive: true });
  const db = new DatabaseSync(filePath);
  try {
    db.exec(
      "CREATE TABLE marker (id INTEGER PRIMARY KEY); INSERT INTO marker (id) VALUES (1);",
    );
  } finally {
    db.close();
  }
}

test("NAVTALLY_DB_PATH wins over NORTHSTAR_DB_PATH", () => {
  withTempProject(
    { navtally: "/tmp/navtally-preferred.db", northstar: "/tmp/legacy.db" },
    () => {
      assert.equal(databasePath(), "/tmp/navtally-preferred.db");
    },
  );
});

test("NORTHSTAR_DB_PATH is honoured as a fallback", () => {
  withTempProject({ northstar: "/tmp/legacy-only.db" }, () => {
    assert.equal(databasePath(), "/tmp/legacy-only.db");
  });
});

test("the default path is data/navtally.db when no override is set", () => {
  withTempProject({}, (dir) => {
    assert.equal(databasePath(), path.join(dir, "data", "navtally.db"));
  });
});

test("an existing Northstar database is reused when navtally.db is absent", () => {
  withTempProject({}, (dir) => {
    createSyntheticDatabase(path.join(dir, "data", "northstar.db"));
    assert.equal(databasePath(), path.join(dir, "data", "northstar.db"));
  });
});

test("data/navtally.db is preferred once it exists", () => {
  withTempProject({}, (dir) => {
    createSyntheticDatabase(path.join(dir, "data", "northstar.db"));
    createSyntheticDatabase(path.join(dir, "data", "navtally.db"));
    assert.equal(databasePath(), path.join(dir, "data", "navtally.db"));
  });
});
