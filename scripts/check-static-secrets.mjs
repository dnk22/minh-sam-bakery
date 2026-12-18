import { execFileSync } from "node:child_process";
import { lstat, readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const rules = [
  ["private-key", /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/],
  ["github-token", /\b(?:gh[pousr]_[a-z0-9]{36,}|github_pat_[a-z0-9_]{40,})\b/i],
  ["aws-access-key-id", /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ["stripe-secret", /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/],
  ["cloud-api-key", /\bAIza[A-Za-z0-9_-]{35}\b/],
  ["slack-token", /\bxox[baprs]-[A-Za-z0-9-]{16,}\b/],
  ["jwt", /\beyJ[A-Za-z0-9_-]{6,}\.eyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{24,}\b/],
  ["database-credentials", /(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|rediss?):\/\/[^\s/:@]+:[^\s/@]+@[^\s/]+/i],
];
const artifactRules = [
  ["fixture-account-material", /fixture-session-secret|bakery-fixture-(?:access|refresh)|bakery-fixture-person@example\.test/i],
];

export function secretRules(content, artifact = false, knownValues = []) {
  const matched = [...rules, ...(artifact ? artifactRules : [])].flatMap(([id, pattern]) => pattern.test(content) ? [id] : []);
  if (artifact && knownValues.some(value => value.length >= 12 && content.includes(value))) {
    matched.push("configured-secret");
  }
  return matched;
}

async function filesUnder(root, prefix = "") {
  const paths = [];
  for (const name of await readdir(join(root, prefix))) {
    const path = prefix ? prefix + "/" + name : name;
    const entry = await lstat(join(root, path));
    if (entry.isDirectory()) paths.push(...await filesUnder(root, path));
    else if (entry.isFile()) paths.push(path);
    else throw new Error("Unexpected non-file or symlink in publication artifact");
  }
  return paths;
}

function printablePath(path, knownValues) {
  return secretRules(path, true, knownValues).length ? "[redacted path]" : JSON.stringify(path);
}

/**
 * @param {string} root
 * @param {string[]} files
 * @param {{ artifact?: boolean, knownValues?: string[] }} [options]
 */
export async function scanReleaseMaterial(root, files, { artifact = false, knownValues = [] } = {}) {
  let textCount = 0;
  let binaryCount = 0;
  const findings = [];
  const decoder = new TextDecoder("utf-8", { fatal: true });
  for (const path of files) {
    const fullPath = join(root, path);
    const entry = await lstat(fullPath);
    if (!entry.isFile()) throw new Error("Secret scan rejected a special file or symlink");
    const fileName = printablePath(path, knownValues);
    const pathMatches = secretRules(path, artifact, knownValues);
    for (const rule of pathMatches) findings.push({ rule, file: fileName, line: 0 });
    if (/(?:^|\/)\.env(?:$|\.)/.test(path) && (artifact || path !== ".env.example")) {
      findings.push({ rule: "environment-file", file: fileName, line: 0 });
    }
    const bytes = await readFile(fullPath);
    // UTF-8 text includes minified JS, HTML, JSON, source maps and SVG.
    // Binary archives are scanned by scanning their unpacked contents, not
    // expecting format-specific data from this textual detector.
    let content;
    try {
      content = decoder.decode(bytes);
    } catch {
      binaryCount++;
      continue;
    }
    if (content.includes("\0")) { binaryCount++; continue; }
    textCount++;
    for (const [line, text] of content.split(/\r?\n/).entries()) {
      for (const rule of secretRules(text, artifact, knownValues)) {
        findings.push({ rule, file: fileName, line: line + 1 });
      }
    }
  }
  return { findings, textCount, binaryCount };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [mode, directory, ...extra] = process.argv.slice(2);
  if (extra.length || !["--source", "--artifact"].includes(mode) ||
      (mode === "--source" && directory) || (mode === "--artifact" && !directory)) {
    throw new Error("Usage: check-static-secrets.mjs --source | --artifact UNPACKED_DIR");
  }
  const artifact = mode === "--artifact";
  const root = resolve(directory ?? ".");
  const files = artifact
    ? await filesUnder(root)
    : [...new Set(execFileSync("git", ["ls-files", "--cached", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean))];
  if (!files.length) throw new Error("Refusing to certify an empty secret scan");
  const knownValues = Object.entries(process.env)
    .filter(([key]) => /(?:SECRET|TOKEN|PASSWORD|PRIVATE_KEY|DATABASE_URL)$/.test(key) && !key.startsWith("NEXT_PUBLIC_"))
    .map(([, value]) => value);
  const result = await scanReleaseMaterial(root, files, { artifact, knownValues });
  for (const finding of result.findings) {
    console.error(`Potential credential: ${finding.rule} in ${finding.file}:${finding.line}`);
  }
  if (result.findings.length) process.exitCode = 1;
  else console.log(`Secret scan passed: ${result.textCount} text files; ${result.binaryCount} binary files not interpreted.`);
}
