// Copyright 2026, TreeCityWes
// SPDX-License-Identifier: Apache-2.0

import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const [tag, releaseDir = "release"] = process.argv.slice(2);
const match = /^v(\d+\.\d+\.\d+(?:-(beta|alpha)\.\d+)?)$/.exec(tag ?? "");
if (!match) {
    throw new Error(`Unsupported release tag: ${tag ?? "<missing>"}`);
}

const version = match[1];
const channel = match[2] ?? "latest";
const files = (await readdir(releaseDir, { withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();

const checksumName = "SHA256SUMS.txt";
if (!files.includes(checksumName)) {
    throw new Error(`${checksumName} is missing`);
}

for (const file of files) {
    if (path.basename(file) !== file || file.endsWith(".map") || file.startsWith("builder-")) {
        throw new Error(`Unsafe release asset: ${file}`);
    }
}

const checksumText = await readFile(path.join(releaseDir, checksumName), "utf8");
const checksummed = checksumText
    .trim()
    .split(/\r?\n/)
    .map((line) => {
        const checksumMatch = /^([a-f0-9]{64}) {2}([^/\\]+)$/.exec(line);
        if (!checksumMatch) {
            throw new Error(`Malformed checksum line: ${line}`);
        }
        return checksumMatch[2];
    })
    .sort();

const expectedChecksummed = files.filter((file) => file !== checksumName);
if (JSON.stringify(checksummed) !== JSON.stringify(expectedChecksummed)) {
    throw new Error("SHA256SUMS.txt must cover every release asset exactly once");
}

const manifests = [`${channel}.yml`, `${channel}-mac.yml`, `${channel}-linux.yml`, `${channel}-linux-arm64.yml`];
for (const manifest of manifests) {
    if (!files.includes(manifest)) {
        throw new Error(`Required updater manifest is missing: ${manifest}`);
    }
    const contents = await readFile(path.join(releaseDir, manifest), "utf8");
    if (!new RegExp(`^version:\\s*["']?${version.replaceAll(".", "\\.")}["']?\\s*$`, "m").test(contents)) {
        throw new Error(`${manifest} does not declare release version ${version}`);
    }
    const referencedAssets = [...contents.matchAll(/^\s*(?:-\s*)?url:\s*["']?([^"'\r\n]+?)["']?\s*$/gm)].map(
        ([, asset]) => asset
    );
    if (referencedAssets.length === 0 || !contents.includes("sha512:")) {
        throw new Error(`${manifest} has no hashed updater payload`);
    }
    for (const asset of referencedAssets) {
        if (path.basename(asset) !== asset || !files.includes(asset)) {
            throw new Error(`${manifest} references a missing or unsafe asset: ${asset}`);
        }
    }
}

const windowsInstaller = `TreeSpace-win32-x64-${version}.exe`;
for (const asset of [windowsInstaller, `${windowsInstaller}.blockmap`]) {
    if (!files.includes(asset)) {
        throw new Error(`Required Windows updater asset is missing: ${asset}`);
    }
}

console.log(`Verified ${files.length} ${channel} release assets for ${tag}`);
