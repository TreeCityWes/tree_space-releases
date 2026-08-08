// Copyright 2026, TreeCityWes
// SPDX-License-Identifier: Apache-2.0

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const directory = await mkdtemp(path.join(os.tmpdir(), "treespace-release-test-"));
const version = "0.1.0-beta.5";
const manifests = ["beta.yml", "beta-mac.yml", "beta-linux.yml", "beta-linux-arm64.yml"];
const installer = `TreeSpace-win32-x64-${version}.exe`;
const assets = [installer, `${installer}.blockmap`, ...manifests];

try {
    for (const asset of assets) {
        const contents = asset.endsWith(".yml")
            ? `version: ${version}\nfiles:\n  - url: ${installer}\n    sha512: placeholder\n`
            : asset;
        await writeFile(path.join(directory, asset), contents);
    }
    const checksums = [];
    for (const asset of [...assets].sort()) {
        const contents = await readFile(path.join(directory, asset));
        checksums.push(`${createHash("sha256").update(contents).digest("hex")}  ${asset}`);
    }
    await writeFile(path.join(directory, "SHA256SUMS.txt"), `${checksums.join("\n")}\n`);

    const output = execFileSync(process.execPath, ["scripts/verify-release.mjs", "v0.1.0-beta.5", directory], {
        encoding: "utf8",
    });
    assert.match(output, /Verified 7 beta release assets/);

    await writeFile(path.join(directory, "unexpected.exe"), "not checksummed");
    const rejected = spawnSync(process.execPath, ["scripts/verify-release.mjs", "v0.1.0-beta.5", directory], {
        encoding: "utf8",
    });
    assert.notEqual(rejected.status, 0);
    assert.match(rejected.stderr, /SHA256SUMS\.txt must cover every release asset exactly once/);
} finally {
    await rm(directory, { recursive: true, force: true });
}
