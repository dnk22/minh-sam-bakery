import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { constants } from "node:fs";
import {
  chmod, copyFile, lstat, mkdir, mkdtemp, readFile, readdir, readlink, rename, rm, symlink,
} from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

const commitPattern = /^[a-f0-9]{40}$/;
const digestPattern = /^[a-f0-9]{64}$/;
const hash = bytes => createHash("sha256").update(bytes).digest("hex");

async function plainFile(path) {
  assert((await lstat(path)).isFile(), "Release contains a symlink or special file");
  return readFile(path);
}

async function inventory(root, prefix = "") {
  assert((await lstat(root)).isDirectory(), "Expected a real release directory");
  const result = [];
  for (const name of await readdir(root)) {
    assert(name !== "." && name !== ".." && !/[\\\x00-\x1f\x7f]/.test(name), "Invalid artifact name");
    const path = prefix + name;
    const fullPath = join(root, name);
    const info = await lstat(fullPath);
    if (info.isDirectory()) result.push(...await inventory(fullPath, path + "/"));
    else {
      assert(info.isFile(), "Release contains a symlink or special file");
      result.push({ path, sha256: hash(await plainFile(fullPath)), bytes: info.size });
    }
  }
  return result;
}

export async function verifyRelease(directory, commit, manifestDigest) {
  assert.match(commit, commitPattern, "Use the exact 40-character Git SHA");
  assert.match(manifestDigest, digestPattern, "Use an independently trusted manifest SHA256");
  const bytes = await plainFile(join(directory, "manifest.json"));
  assert.equal(hash(bytes), manifestDigest, "Untrusted release manifest");
  const manifest = JSON.parse(bytes);
  assert.equal(manifest.sha, commit, "Artifact commit does not match");
  const actual = await inventory(join(directory, "out"));
  const actualByPath = new Map(actual.map(entry => [entry.path, entry.sha256]));
  assert.equal(manifest.count, actual.length, "Unexpected release file count");
  assert.equal(manifest.bytes, actual.reduce((sum, entry) => sum + entry.bytes, 0), "Unexpected release byte count");
  assert(Array.isArray(manifest.files) && manifest.files.length === actual.length, "Invalid inventory");
  for (const entry of manifest.files) {
    assert(entry && typeof entry.path === "string" && digestPattern.test(entry.sha256), "Invalid manifest entry");
    assert.equal(actualByPath.get(entry.path), entry.sha256, "Missing, duplicate or changed release file");
    actualByPath.delete(entry.path);
  }
  assert.equal(actualByPath.size, 0, "Unlisted release files");
  const paths = new Set(actual.map(entry => entry.path));
  for (const required of ["index.html", "cms/index.html", "404.html"]) {
    assert(paths.has(required), "Release lacks a required application shell");
  }
  return actual;
}

async function makeRealDirectory(path) {
  await mkdir(path, { recursive: true });
  assert((await lstat(path)).isDirectory(), "Expected a real directory under release root");
}

async function withReleaseLock(root, operation) {
  await makeRealDirectory(root);
  const lock = join(root, ".release-lock");
  await mkdir(lock, { mode: 0o700 });
  try {
    return await operation();
  } finally {
    await rm(lock, { recursive: true, force: true });
  }
}

async function retainAssets(root, release, files) {
  const assetRoot = join(root, "assets");
  await makeRealDirectory(assetRoot);
  for (const { path, sha256 } of files.filter(entry => entry.path.startsWith("_next/static/"))) {
    let parent = assetRoot;
    for (const part of path.split("/").slice(0, -1)) {
      parent = join(parent, part);
      await makeRealDirectory(parent);
    }
    const destination = join(assetRoot, path);
    // Copy to a private sibling first. Never serve a partly copied asset.
    const scratch = await mkdtemp(join(parent, ".asset-"));
    try {
      const copy = join(scratch, "content");
      await copyFile(join(release, "out", path), copy, constants.COPYFILE_EXCL);
      assert.equal(hash(await plainFile(copy)), sha256, "Asset changed while copying");
      if (await lstat(destination).then(() => true, error => {
        if (error.code === "ENOENT") return false;
        throw error;
      })) {
        assert.equal(hash(await plainFile(destination)), sha256, "An old asset URL would change bytes");
      } else {
        await rename(copy, destination);
      }
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  }
}

/**
 * The origin must be a trusted, unpacked CI artifact. Install only its verified
 * out files plus the manifest; the store must have a single trusted writer.
 */
export async function stageRelease(root, artifact, commit, manifestDigest) {
  const verified = await verifyRelease(artifact, commit, manifestDigest);
  return withReleaseLock(root, async () => {
    const releases = join(root, "releases");
    await makeRealDirectory(releases);
    const target = join(releases, commit);
    assert.equal(await lstat(target).then(() => true, error => {
      if (error.code === "ENOENT") return false;
      throw error;
    }), false, "Release SHA already staged; not overwriting immutable release");

    const scratch = await mkdtemp(join(releases, ".incoming-"));
    try {
      await copyFile(join(artifact, "manifest.json"), join(scratch, "manifest.json"), constants.COPYFILE_EXCL);
      for (const { path } of verified) {
        const destination = join(scratch, "out", path);
        await mkdir(dirname(destination), { recursive: true });
        await copyFile(join(artifact, "out", path), destination, constants.COPYFILE_EXCL);
      }
      const staged = await verifyRelease(scratch, commit, manifestDigest);
      await retainAssets(root, scratch, staged);
      // Incoming directories use 0700; Nginx needs read/traverse only AFTER
      // approved staging. A non-sensitive public export uses standard modes.
      await chmod(scratch, 0o755);
      await rename(scratch, target);
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  });
}

/** Only the current pointer changes. This helper never edits/reloads Nginx. */
export async function pointRelease(root, commit, manifestDigest) {
  return withReleaseLock(root, async () => {
    const releases = join(root, "releases");
    assert((await lstat(releases)).isDirectory(), "Expected a real releases directory");
    assert.match(commit, commitPattern, "Use the exact 40-character Git SHA");
    const target = join(releases, commit);
    assert((await lstat(target)).isDirectory(), "Expected a real staged release");
    await verifyRelease(target, commit, manifestDigest);

    const current = join(root, "current");
    try {
      const previous = await readlink(current);
      assert(/^releases\/[a-f0-9]{40}$/.test(previous), "Refusing to replace an unmanaged pointer");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    const scratch = await mkdtemp(join(root, ".pointer-"));
    try {
      const next = join(scratch, "next");
      await symlink(`releases/${commit}`, next);
      // Same filesystem, no unlink-gap: clients can see the old or new release.
      await rename(next, current);
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [mode, rawRoot, commit, digest, artifact, ...extra] = process.argv.slice(2);
  if (!rawRoot || !commit || !digest || extra.length ||
      (mode === "stage" && !artifact) || (mode === "point" && artifact) || !["stage", "point"].includes(mode)) {
    throw new Error("Usage: static-release-pointer.mjs stage ROOT COMMIT MANIFEST_SHA256 ARTIFACT_DIR | point ROOT COMMIT MANIFEST_SHA256");
  }
  const root = resolve(rawRoot);
  assert(root !== sep, "Refusing the filesystem root");
  if (mode === "stage") await stageRelease(root, resolve(artifact), commit, digest);
  else await pointRelease(root, commit, digest);
}
