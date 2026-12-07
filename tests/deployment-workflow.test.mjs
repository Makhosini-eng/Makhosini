import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workflowPath = path.join(
  repoRoot,
  ".github",
  "workflows",
  "deploy-world-engine-development.yml"
);

test("isolated deployment pipeline uses dependency and test commands supported by Revenue Hub", () => {
  const workflow = fs.readFileSync(workflowPath, "utf8");
  const revenueHubTestStep = workflow.split("- name: Test Revenue Hub")[1]?.split("- name: Install Wrangler CLI")[0];

  assert.ok(revenueHubTestStep, "Revenue Hub test step must exist");
  assert.match(revenueHubTestStep, /npm install --ignore-scripts/);
  assert.doesNotMatch(revenueHubTestStep, /npm ci\b/);
  assert.match(revenueHubTestStep, /python -m unittest discover -s test -p '\*_test\.py'/);
});

test("isolated deployment refuses to reuse the production D1 database", () => {
  const workflow = fs.readFileSync(workflowPath, "utf8");
  assert.match(workflow, /DEV_DB_ID === productionId/);
  assert.match(workflow, /capital-king-revenue-hub-dev/);
  assert.match(workflow, /ENVIRONMENT = 'development'/);
});
