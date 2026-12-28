#!/usr/bin/env node
"use strict";
// Tests for the harness split in guard.js. Codex CLI (0.166) treats permissionDecision "ask"
// as unsupported and runs the call, so on a Codex payload the patch asks become denies.
// Claude Code never runs apply_patch from a shell, so it gets no shell-patch check. SQL asks stay
// asks on both. Codex is recognized by the turn_id + model fields its PreToolUse stdin always
// carries (codex-rs/hooks/src/schema.rs); Claude Code's PreToolUse input has neither.
const { test } = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");
const { spawnSync } = require("node:child_process");
const guard = require("./guard.js");

const P = (...l) => ["*** Begin Patch", ...l, "*** End Patch"].join("\n");

const CODEX = {
  session_id: "s-1",
  turn_id: "t-1",
  transcript_path: null,
  hook_event_name: "PreToolUse",
  model: "gpt-test",
  permission_mode: "default",
  tool_use_id: "call-1",
};
const CLAUDE = {
  session_id: "s-1",
  transcript_path: "/tmp/t.jsonl",
  permission_mode: "default",
  hook_event_name: "PreToolUse",
  tool_use_id: "toolu_1",
};
function on(harness, tool_name, tool_input, cwd = "/tmp/allowed") {
  const r = guard.decide({ ...harness, tool_name, tool_input, cwd }, {});
  return r ? r.decision : "allow";
}
const both = (...a) => [on(CODEX, ...a), on(CLAUDE, ...a)];

// ── Detection ────────────────────────────────────────────────────────────────
test("detection: a Codex payload (turn_id + model) is Codex", () =>
  assert.equal(guard.isCodexPayload({ ...CODEX, tool_name: "Bash" }), true));
test("detection: a Claude Code payload is not Codex", () =>
  assert.equal(guard.isCodexPayload({ ...CLAUDE, tool_name: "Bash" }), false));
test("detection: a payload with neither field is not Codex", () =>
  assert.equal(guard.isCodexPayload({ tool_name: "Bash", tool_input: { command: "ls" } }), false));
test("detection: only one of the two fields, or non-string values, is not Codex", () => {
  assert.equal(guard.isCodexPayload({ turn_id: "t-1" }), false);
  assert.equal(guard.isCodexPayload({ model: "m" }), false);
  assert.equal(guard.isCodexPayload({ turn_id: 1, model: "m" }), false);
  assert.equal(guard.isCodexPayload(null), false);
});
test("detection: an apply_patch payload is Codex even without turn_id/model", () => {
  assert.equal(guard.isCodexPayload({ tool_name: "apply_patch", tool_input: { command: "x" } }), true);
  // so a malformed patch still denies (never an ask that Codex would fail open on)
  const r = guard.decide(
    { tool_name: "apply_patch", tool_input: { command: "not a patch" }, cwd: "/tmp/allowed" },
    {},
  );
  assert.equal(r.decision, "deny");
});

// ── Patch checks: deny on Codex ──────────────────────────
test("apply_patch: a malformed patch → deny on any payload (apply_patch is Codex-only)", () =>
  assert.deepEqual(both("apply_patch", { command: "*** Add File: a.py\n+x" }), ["deny", "deny"]));
test("shell form: a secret-file patch is denied on Codex; Claude Code keeps main's allow", () =>
  assert.deepEqual(both("Bash", { command: `apply_patch <<'EOF'\n${P("*** Add File: ." + "env", "+x")}\nEOF` }), [
    "deny",
    "allow",
  ]));

// ── Every other ask stays an ask on both (Codex ignores it) ──────────────────
test("SQL guard: an ask on both harnesses", () =>
  assert.deepEqual(both("Bash", { command: "psql -c 'DROP TABLE users'" }), ["ask", "ask"]));
test("deny layers deny on both harnesses", () =>
  assert.deepEqual(both("Bash", { command: "r" + "m -rf ~" }), ["deny", "deny"]));

// ── Claude Code never runs apply_patch, so a file that only quotes a patch is allowed ──
test("Claude Code: a docs heredoc quoting a patch is allowed", () =>
  assert.equal(
    on(CLAUDE, "Bash", {
      command: `cat > docs/codex.md <<'EOF'\nCodex applies patches with apply_patch:\n${P("*** Add File: src/app.py", "+x")}\nEOF`,
    }),
    "allow",
  ));

// ── Fail closed when guard itself breaks ──────────────────────────────────────
function spawnGuard(guardPath, payload, preload) {
  const args = preload ? ["-r", preload, guardPath] : [guardPath];
  const r = spawnSync(process.execPath, args, {
    input: JSON.stringify(payload),
    encoding: "utf8",
    env: { ...process.env, KEYSTONE_GUARD_OFF: "" },
  });
  const o = JSON.parse(r.stdout || "{}");
  return o.hookSpecificOutput ? o.hookSpecificOutput.permissionDecision : "allow";
}
const SHELL_PATCH = `apply_patch <<'EOF'\n${P("*** Add File: a.py", "+x")}\nEOF`;
test("main(): an internal error denies ANY Codex call, and asks on Claude Code", () => {
  // Preload a stub that makes String.prototype.replace throw once guard.js has loaded, so
  // evaluating an ordinary Bash call (the allowlist pass) throws inside main() and reaches its catch.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ks-throw-"));
  const preload = path.join(dir, "throw.js");
  fs.writeFileSync(
    preload,
    'process.nextTick(() => { String.prototype.replace = () => { throw new Error("boom"); }; });\n',
  );
  const G = path.join(__dirname, "guard.js");
  const call = { cwd: "/tmp/allowed", tool_name: "Bash", tool_input: { command: "ls -la" } };
  assert.equal(spawnGuard(G, { ...CODEX, ...call }, preload), "deny");
  assert.equal(spawnGuard(G, { ...CLAUDE, ...call }, preload), "ask");
  assert.equal(spawnGuard(G, { ...CODEX, ...call }), "allow"); // no stub: no error
});
test("main(): with patch-paths.js missing, a Codex shell patch is denied and other calls still work", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ks-nopp-"));
  const G = path.join(dir, "guard.js");
  fs.copyFileSync(path.join(__dirname, "guard.js"), G); // no patch-paths.js beside it
  assert.equal(spawnGuard(G, { ...CODEX, cwd: "/tmp/allowed", tool_name: "Bash", tool_input: { command: SHELL_PATCH } }), "deny");
  assert.equal(spawnGuard(G, { ...CODEX, cwd: "/tmp/allowed", tool_name: "apply_patch", tool_input: { command: P("*** Add File: a.py", "+x") } }), "deny");
  assert.equal(spawnGuard(G, { ...CODEX, cwd: "/tmp/allowed", tool_name: "Bash", tool_input: { command: "ls -la" } }), "allow");
  assert.equal(spawnGuard(G, { ...CLAUDE, cwd: "/tmp/allowed", tool_name: "Bash", tool_input: { command: "r" + "m -rf ~" } }), "deny");
});
