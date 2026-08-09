# Tegami release state

This directory is managed by [Tegami](https://tegami.fuma-nama.dev/), the versioning and publishing tool used by this repository.

Tegami creates `publish-lock.yaml` as part of the Version Packages pull request. The lock records the packages and versions that should be published after that pull request is merged.

Do not copy a lock file from another repository or create one manually. Release configuration lives in [`scripts/tegami.mts`](../scripts/tegami.mts), while pending release notes are added through Tegami's changelog workflow.
