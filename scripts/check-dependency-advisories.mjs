import { spawnSync } from "node:child_process";

const result = spawnSync("pnpm", ["audit", "--json"], {
  encoding: "utf8", timeout: 120_000, maxBuffer: 16 * 1024 * 1024,
});
let report;
try {
  report = JSON.parse(result.stdout ?? "");
} catch {
  // Registry diagnostics may echo credentials or configured endpoints; never
  // print raw stdout/stderr, argv or environment and never pass on no result.
  console.error("Dependency audit unavailable: registry response was not a usable advisories report.");
  process.exit(1);
}
const severities = ["info", "low", "moderate", "high", "critical"];
const counts = report?.metadata?.vulnerabilities;
if (!result.error && [0, 1].includes(result.status) &&
    report?.advisories && typeof report.advisories === "object" && !Array.isArray(report.advisories) &&
    severities.every(level => Number.isInteger(counts?.[level]) && counts[level] >= 0) &&
    (result.status === 0 || severities.some(level => counts[level] > 0))) {
  console.log("Dependency audit:", severities.map(level => `${level}=${counts[level]}`).join(" "));
  // Summaries contain only format-checked public identifiers; registry paths,
  // local filenames and advisory HTML are deliberately not printed.
  const items = new Set();
  for (const entry of Object.values(report.advisories)) {
    const { github_advisory_id: id, module_name: pkg, severity } = entry;
    if (typeof id === "string" && /^GHSA(?:-[a-z0-9]{4}){3}$/i.test(id) &&
        typeof pkg === "string" && /^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i.test(pkg) &&
        severities.includes(severity)) {
      items.add(`${severity}: ${pkg} ${id}`);
    }
  }
  for (const item of [...items].sort()) console.log(item);
  if (counts.high || counts.critical) {
    console.error("High/critical advisories block publication. Upgrade/remediate and rerun; no ignore list is applied.");
    process.exitCode = 1;
  }
} else {
  console.error("Dependency audit unavailable or incomplete; no clean result was inferred.");
  process.exitCode = 1;
}
