# TreeSpace releases

This public, binary-only repository is the official distribution endpoint for
TreeSpace desktop installers and automatic-update metadata.

Download the newest signed build from [Releases](https://github.com/TreeCityWes/tree_space-releases/releases). On Windows,
use the `TreeSpace-win32-x64-*.exe` installer for automatic upgrades. Each
release also includes `SHA256SUMS.txt`; GitHub Actions verifies every published
asset against it and records artifact attestations.

Release assets are assembled in the private source repository, validated while
the release is still a draft, and published here only after maintainer review.
This repository does not accept application-source changes.

Do not install a release if its checksum verification workflow failed, its
installer signature is missing or invalid, or the release notes identify it as
withdrawn.
