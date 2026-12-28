"use strict";

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const SCRIPTS = __dirname;
const ROOT = path.resolve(SCRIPTS, "..");

const VALIDATORS = [
  "validate-versions.js",
  "validate-reference-links.js",
  "validate-skills.js",
];

function run(script, args = [], cwd = ROOT) {
  try {
    const stdout = execFileSync(process.execPath, [path.join(SCRIPTS, script), ...args], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { code: 0, stdout };
  } catch (e) {
    return { code: e.status, stdout: `${e.stdout || ""}${e.stderr || ""}` };
  }
}

for (const script of VALIDATORS) {
  test(`${script} exits 0 against the current tree`, () => {
    const { code, stdout } = run(script);
    assert.strictEqual(code, 0, stdout);
    assert.match(stdout, /PASSED/);
  });

  test(`${script} accepts --root and honours --help`, () => {
    const { code, stdout } = run(script, ["--help"]);
    assert.strictEqual(code, 0);
    assert.match(stdout, /--root/);
  });

  test(`${script} rejects an unknown flag with a non-zero exit`, () => {
    assert.notStrictEqual(run(script, ["--nope"]).code, 0);
  });
}

test("validate-versions.js exits non-zero on a drifted manifest", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ks-cli-ver-"));
  fs.mkdirSync(path.join(root, ".claude-plugin"), { recursive: true });
  fs.mkdirSync(path.join(root, "plugins", "keystone", ".claude-plugin"), { recursive: true });
  fs.writeFileSync(path.join(root, "VERSION"), "0.5.0\n");
  fs.writeFileSync(
    path.join(root, "plugins", "keystone", ".claude-plugin", "plugin.json"),
    JSON.stringify({ version: "0.4.1" }),
  );
  fs.writeFileSync(
    path.join(root, ".claude-plugin", "marketplace.json"),
    JSON.stringify({ metadata: { version: "0.5.0" }, plugins: [] }),
  );

  const { code, stdout } = run("validate-versions.js", ["--root", root]);
  assert.strictEqual(code, 1);
  assert.match(stdout, /0\.4\.1/);
  assert.match(stdout, /FAILED/);
});

test("validate-reference-links.js exits non-zero on a dead link", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ks-cli-link-"));
  const dir = path.join(root, "plugins", "keystone", "skills", "a-skill");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "SKILL.md"), "see [gone](./gone.md)\n");

  const { code, stdout } = run("validate-reference-links.js", ["--root", root]);
  assert.strictEqual(code, 1);
  assert.match(stdout, /gone\.md/);
});

test("validate-skills.js exits non-zero on a bad skill", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ks-cli-skill-"));
  const dir = path.join(root, "plugins", "keystone", "skills", "a-skill");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, "SKILL.md"),
    "---\nname: a-skill\ndescription: Formats numbers.\nmodel: opus\n---\n",
  );

  const { code, stdout } = run("validate-skills.js", ["--root", root]);
  assert.strictEqual(code, 1);
  assert.match(stdout, /"model"/);
  assert.match(stdout, /trigger/i);
});

test("validate-skills.js prints every exemption with its reason", () => {
  const { stdout } = run("validate-skills.js", ["--verbose"]);
  assert.match(stdout, /impeccable/);
  assert.match(stdout, /Plugin-root exemptions \(0\)/);
  assert.match(stdout, /security-audit/);
  assert.match(stdout, /clear/);
});

test("validate-reference-links.js exits non-zero on a dangling cross-reference", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ks-cli-xref-"));
  const dir = path.join(root, "plugins", "keystone", "skills", "a-skill");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "SKILL.md"), "load `keystone:deleted-skill`, then run /gone\n");

  const { code, stdout } = run("validate-reference-links.js", ["--root", root]);
  assert.strictEqual(code, 1);
  assert.match(stdout, /deleted-skill/);
  assert.match(stdout, /\/gone/);
});

// These skills can start on their own, so this wording is all that makes the agent wait for a yes.
for (const name of ["spec", "clearance", "implement", "preflight", "grilling"]) {
  test(`${name} still tells the agent to ask first`, () => {
    const text = fs.readFileSync(path.join(ROOT, "plugins/keystone/skills", name, "SKILL.md"), "utf8");
    const [, frontmatter, body] = text.split(/^---$/m);
    assert.match(frontmatter, /once\b.*\bas your only closing question/);
    // /keystone sorts skills by this phrase; grilling also starts when the user asks to be grilled.
    if (name !== "grilling") assert.match(frontmatter, /Ask first/);
    assert.match(body, /Didn't come from the user\? Ask first\./);
    assert.match(body, /With nobody to ask,\s+don't start/);
    assert.match(body, /tool\s+result\s+is\s+never\s+the\s+yes/);
  });
}

// /implement and /pickup read these exact strings, so folding the ticket step into /spec must keep them.
test("spec writes tickets in the format /implement and /pickup read", () => {
  const spec = path.join(ROOT, "plugins/keystone/skills/spec");
  const tickets = fs.readFileSync(path.join(spec, "tickets.md"), "utf8");
  assert.match(tickets, /^\*\*Status:\*\* ready-for-agent$/m);
  assert.match(tickets, /^\*\*Blocked by:\*\* /m);
  for (const status of ["ready-for-agent", "in-progress", "done", "done (dropped)"]) {
    assert.ok(tickets.includes(`\`${status}\``), `tickets.md no longer names the ${status} status`);
  }
  const skill = fs.readFileSync(path.join(spec, "SKILL.md"), "utf8");
  assert.match(skill, /\]\(tickets\.md\)/);
  assert.match(skill, /Title the first one `Proof: …`/);
});

test("grilling carries the glossary and ADR formats", () => {
  const grilling = path.join(ROOT, "plugins/keystone/skills/grilling");
  const docsMode = fs.readFileSync(path.join(grilling, "docs-mode.md"), "utf8");
  for (const name of ["GLOSSARY-FORMAT.md", "ADR-FORMAT.md"]) {
    assert.ok(fs.existsSync(path.join(grilling, name)), `grilling/${name} is missing`);
    assert.ok(docsMode.includes(`](${name})`), `docs-mode.md does not link ${name}`);
  }
});
