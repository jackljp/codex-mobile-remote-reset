#!/usr/bin/env node
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const childProcess = require("child_process");

const codexDir = process.env.CODEX_HOME || path.join(os.homedir(), ".codex");
const waitMs = Number(process.env.WAIT_MS || 30 * 60 * 1000);

const globalStatePath = path.join(codexDir, ".codex-global-state.json");
const sqlitePath = path.join(codexDir, "state_5.sqlite");

const keysToDelete = [
  "electron-remote-control-client-enrollments",
  "electron-local-remote-control-environment-id",
  "electron-local-remote-control-installation-id",
  "codex-mobile-setup-completed",
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isCodexMainRunning() {
  try {
    const output = childProcess.execFileSync("/bin/ps", ["-axo", "pid,args"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return output
      .split("\n")
      .some((line) =>
        line.includes("/Applications/Codex.app/Contents/MacOS/Codex"),
      );
  } catch {
    return false;
  }
}

function backupFile(file) {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backup = `${file}.remote-reset-${stamp}.bak`;
  fs.copyFileSync(file, backup);
  return backup;
}

function cleanGlobalState() {
  if (!fs.existsSync(globalStatePath)) {
    console.log(`missing ${globalStatePath}`);
    return;
  }

  const state = JSON.parse(fs.readFileSync(globalStatePath, "utf8"));
  let changed = false;

  for (const key of keysToDelete) {
    if (Object.prototype.hasOwnProperty.call(state, key)) {
      delete state[key];
      changed = true;
    }
  }

  const atomState = state["electron-persisted-atom-state"];
  if (atomState && typeof atomState === "object" && !Array.isArray(atomState)) {
    for (const key of Object.keys(atomState)) {
      const lower = key.toLowerCase();
      if (
        lower.includes("remote-control") ||
        lower.includes("remote_control") ||
        lower.includes("codex-mobile")
      ) {
        delete atomState[key];
        changed = true;
      }
    }
  }

  if (!changed) {
    console.log(`no remote/mobile keys found in ${globalStatePath}`);
    return;
  }

  const backup = backupFile(globalStatePath);
  const tmp = `${globalStatePath}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, `${JSON.stringify(state, null, 2)}\n`, {
    mode: fs.statSync(globalStatePath).mode,
  });
  fs.renameSync(tmp, globalStatePath);
  console.log(`cleaned ${globalStatePath}`);
  console.log(`backup ${backup}`);
}

function cleanSqliteEnrollment() {
  if (!fs.existsSync(sqlitePath)) {
    console.log(`missing ${sqlitePath}`);
    return;
  }

  const backup = backupFile(sqlitePath);
  const sqlite3 = process.env.SQLITE3 || "sqlite3";
  const result = childProcess.spawnSync(
    sqlite3,
    [
      sqlitePath,
      "delete from remote_control_enrollments; select changes();",
    ],
    { encoding: "utf8" },
  );

  if (result.error) {
    console.log(`backup ${backup}`);
    throw result.error;
  }

  if (result.status !== 0) {
    console.log(`backup ${backup}`);
    throw new Error(result.stderr || `sqlite3 exited with ${result.status}`);
  }

  console.log(`cleared remote_control_enrollments rows: ${result.stdout.trim()}`);
  console.log(`backup ${backup}`);
}

(async () => {
  console.log("waiting for Codex Desktop to quit");
  const deadline = Date.now() + waitMs;
  while (Date.now() < deadline && isCodexMainRunning()) {
    await sleep(1000);
  }

  if (isCodexMainRunning()) {
    throw new Error("Codex Desktop is still running; quit with Cmd+Q and try again");
  }

  cleanGlobalState();
  cleanSqliteEnrollment();
  console.log("done");
})().catch((error) => {
  console.error(error && error.stack ? error.stack : String(error));
  process.exit(1);
});
