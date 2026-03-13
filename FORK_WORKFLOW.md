# Fork Workflow Guide

This repo is a fork of [apache/superset](https://github.com/apache/superset).

## Branch Structure

| Branch | Purpose |
|--------|---------|
| `main` | Our working branch — all Logile customizations live here |
| `superset_main` | Pure upstream mirror of `apache/superset` master — never commit here |

All development should happen on `main` or feature branches off `main`.

---

## Syncing with Upstream Apache Superset

Run this whenever you want to pull in the latest changes from the Apache Superset project.

### Step 1 — Update the upstream mirror

```bash
git checkout superset_main
git fetch upstream
git merge --ff-only upstream/master
git push origin superset_main
```

### Step 2 — Merge upstream updates into our working branch

```bash
git checkout main
git merge superset_main
git push origin main
```

Resolve any merge conflicts in Step 2 before pushing.

---

## First-time Setup

If you have just cloned this repo, add the upstream remote:

```bash
git remote add upstream git@github.com:apache/superset.git
```

Verify your remotes look like this:

```
origin    git@github.com:Logile-Inc/superset.git (fetch)
origin    git@github.com:Logile-Inc/superset.git (push)
upstream  git@github.com:apache/superset.git (fetch)
upstream  git@github.com:apache/superset.git (push)
```
