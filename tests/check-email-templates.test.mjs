import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

test("email templates workflow only compiles, without Azure access", async () => {
  const workflow = await readFile(
    `${root}/.github/workflows/check-email-templates.yml`,
    "utf8",
  );
  const pkg = await readFile(`${root}/package.json`, "utf8");

  assert.match(workflow, /name: Check email templates/);
  assert.match(workflow, /pnpm templates:compile/);
  assert.match(workflow, /push:\n {4}branches: \[main\]\n {4}paths:/);
  assert.match(workflow, /pull_request:\n {4}paths:/);
  assert.equal(
    (workflow.match(/- "content\/email-templates\/\*\*"/g) ?? []).length,
    2,
  );
  assert.match(workflow, /persist-credentials:\s*false/);
  assert.doesNotMatch(
    workflow,
    /id-token|azure\/login|AZURE_|post-kit-publish|secrets\./,
  );
  assert.match(pkg, /templates:compile/);
  assert.doesNotMatch(pkg, /@singleton-sd\/post-kit-publisher/);
});

test("no workflow publishes templates or logs in to Azure", async () => {
  const dir = `${root}/.github/workflows`;
  for (const file of await readdir(dir)) {
    const workflow = await readFile(`${dir}/${file}`, "utf8");
    assert.doesNotMatch(workflow, /azure\/login|post-kit-publish/, file);
  }
});

test("deployment docs describe the email template check", async () => {
  const documentation = await readFile(`${root}/docs/deployment.md`, "utf8");
  assert.match(documentation, /check-email-templates\.yml/);
  assert.match(documentation, /pnpm templates:compile/);
  assert.doesNotMatch(documentation, /AZURE_|post-kit-publish/);
});
