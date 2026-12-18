import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const featureRef = "refs/heads/feat/static-export";
const shaPattern = /^[0-9a-f]{40}$/;
const requiredEvidence = [
  "realSpaLoginRotationRecoveryAndRevocation", "realRoleAndPrivateMedia", "realUploadsAndSyntheticCheckout",
  "realOriginAndCsrf", "spaXssAndOwnerRiskAcceptance", "seoDecision", "backendAndOwnerApproval",
];

function isIsolatedHttpsOrigin(value) {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.origin === value && !url.port &&
      /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z](?:[a-z0-9-]*[a-z0-9])$/i.test(url.hostname) &&
      !/^(?:www\.)?minhsambakery\.vn$/i.test(url.hostname);
  } catch {
    return false;
  }
}

export function checkReleaseGate(config, { ref, stagingOrigin, sha } = {}) {
  if (ref !== featureRef || !shaPattern.test(sha ?? "")) return "Wrong source ref or missing exact commit";
  if (!Array.isArray(config?.approvedStagingOrigins) ||
      !config.approvedStagingOrigins.every(isIsolatedHttpsOrigin) ||
      !isIsolatedHttpsOrigin(stagingOrigin) || !config.approvedStagingOrigins.includes(stagingOrigin)) {
    return "No explicitly approved isolated HTTPS staging origin";
  }
  const accepted = config.acceptedContract;
  if (accepted?.authMode !== "spa-bearer" || accepted.stagingOrigin !== stagingOrigin || accepted.sourceSha !== sha ||
      !["verified", "owner-accepted-residual-risk"].includes(accepted.orderIdempotency) ||
      !/^https:\/\/github\.com\/dnk22\/minh-sam-bakery\/blob\/[0-9a-f]{40}\/docs\/[a-z0-9/_-]+\.md(?:#[a-z0-9-]+)?$/i.test(accepted.evidence ?? "") ||
      !requiredEvidence.every(item => accepted.gates?.[item] === true)) {
    return "Missing SHA-bound staging contract evidence and approvals";
  }
  return null;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const config = JSON.parse(await readFile(new URL("../deploy/static-release-gate.json", import.meta.url), "utf8"));
  const reason = checkReleaseGate(config, {
    ref: process.env.GITHUB_REF,
    sha: process.env.STATIC_CANDIDATE_SHA,
    stagingOrigin: process.env.APPROVED_STAGING_ORIGIN,
  });
  if (reason) {
    console.error(`Release candidate blocked: ${reason}.`);
    process.exitCode = 1;
  } else {
    console.log("Recorded staging contract gate satisfied; exact candidate staging-byte verification is still required.");
  }
}
