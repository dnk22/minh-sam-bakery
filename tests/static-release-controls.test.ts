import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { checkReleaseGate } from "../scripts/check-static-release-gate.mjs";
import { scanReleaseMaterial, secretRules } from "../scripts/check-static-secrets.mjs";

const sha = "d".repeat(40);
const stagingOrigin = "https://bakery-staging.example.test";
const input = { ref: "refs/heads/feat/static-export", sha, stagingOrigin };

test("release gate denies the default config, wrong branch/origin/revision and incomplete evidence", () => {
  assert.match(checkReleaseGate({ approvedStagingOrigins: [], acceptedContract: null }, input) ?? "", /No explicitly approved/);
  const acceptedContract = {
    authMode: "spa-bearer",
    orderIdempotency: "verified",
    stagingOrigin,
    sourceSha: sha,
    evidence: `https://github.com/dnk22/minh-sam-bakery/blob/${"e".repeat(40)}/docs/staging-acceptance.md`,
    gates: {
      realSpaLoginRotationRecoveryAndRevocation: true,
      realRoleAndPrivateMedia: true,
      realUploadsAndSyntheticCheckout: true,
      realOriginAndCsrf: true,
      spaXssAndOwnerRiskAcceptance: true,
      seoDecision: true,
      backendAndOwnerApproval: true,
    },
  };
  const config = { approvedStagingOrigins: [stagingOrigin], acceptedContract };
  assert.equal(checkReleaseGate(config, input), null);
  assert.equal(checkReleaseGate({
    ...config,
    acceptedContract: { ...acceptedContract, orderIdempotency: "owner-accepted-residual-risk" },
  }, input), null);
  assert.notEqual(checkReleaseGate({
    ...config,
    acceptedContract: { ...acceptedContract, orderIdempotency: "unknown" },
  }, input), null);
  for (const authMode of ["cookie", "spa-fixture", undefined]) {
    assert.notEqual(checkReleaseGate({
      ...config,
      acceptedContract: { ...acceptedContract, authMode },
    }, input), null);
  }
  assert.notEqual(checkReleaseGate(config, { ...input, ref: "refs/heads/main" }), null);
  assert.notEqual(checkReleaseGate(config, { ...input, sha: "f".repeat(40) }), null);
  assert.notEqual(checkReleaseGate(config, { ...input, stagingOrigin: stagingOrigin + "/" }), null);
  const production = "https://minhsambakery.vn";
  assert.notEqual(checkReleaseGate({
    approvedStagingOrigins: [production],
    acceptedContract: { ...acceptedContract, stagingOrigin: production },
  }, { ...input, stagingOrigin: production }), null);
  assert.notEqual(checkReleaseGate({
    ...config,
    acceptedContract: {
      ...acceptedContract,
      gates: { ...acceptedContract.gates, realSpaLoginRotationRecoveryAndRevocation: false },
    },
  }, input), null);
  assert.notEqual(checkReleaseGate({
    ...config,
    acceptedContract: {
      ...acceptedContract,
      gates: { ...acceptedContract.gates, spaXssAndOwnerRiskAcceptance: false },
    },
  }, input), null);
});

test("secret scan reports location and rule without value and rejects fixture material only in artifacts", async () => {
  const scratch = await mkdtemp(join(tmpdir(), "bakery-secret-test-"));
  try {
    const providerStyle = "ghp_" + "z".repeat(36);
    const nonProviderSecret = "purposefully-synthetic-" + "x".repeat(20);
    const fixtureStyle = "bakery-" + "fixture-access";
    await writeFile(join(scratch, "data.js"), [providerStyle, fixtureStyle, nonProviderSecret].join("\n"));
    await writeFile(join(scratch, ".env.local"), "");
    assert.deepEqual(secretRules(fixtureStyle), []);
    const { findings, textCount } = await scanReleaseMaterial(scratch, [".env.local", "data.js"], {
      artifact: true,
      knownValues: [nonProviderSecret],
    });
    assert.equal(textCount, 2);
    assert.deepEqual(findings, [
      { rule: "environment-file", file: JSON.stringify(".env.local"), line: 0 },
      { rule: "github-token", file: '"data.js"', line: 1 },
      { rule: "fixture-account-material", file: '"data.js"', line: 2 },
      { rule: "configured-secret", file: '"data.js"', line: 3 },
    ]);
    assert.doesNotMatch(JSON.stringify(findings), new RegExp(providerStyle + "|" + nonProviderSecret));
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
});
