---
name: code-review
description: >
  Reviews source code for correctness,
  security vulnerabilities, and maintainability.
---

# Code Review

When reviewing code:

1. Understand its intended behavior.
2. Identify correctness issues.
3. Examine error handling.
4. Identify security vulnerabilities.
5. Recommend maintainable improvements.

Explain findings with concrete examples.

## Supporting references

- For security-sensitive code, read
  `references/security-checklist.md`.
<!-- - For general review structure, read
  `references/review-checklist.md`. -->

Read only the references relevant to the current review.

## Scripts

Before reviewing a set of changes, use
`scripts/check-diff.mjs` to identify changed tracked files,
when shell execution is available.

Review the returned files. Do not assume this script
includes untracked files.