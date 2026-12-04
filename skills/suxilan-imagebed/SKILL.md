---
name: suxilan-imagebed
description: Prepare, upload, verify, and reference Suxilan website images through the local PicList image-bed workflow. Use for homepage covers, article figures, photography originals, image URLs, or Cloud-Image-alpha imagebed operations; do not delete or overwrite remote images without explicit confirmation.
---

# Suxilan Imagebed

Operate the website image bed through PicList's local HTTP API so the GitHub credentials remain in the user's existing PicList configuration.

## Before uploading

- Store blog covers and figures under their year using `YYYYMMDD-HHmmss-SSS.<ext>`. Name photography derivatives `<source-id>--<role>-<size>.webp` inside the work directory.
- Inspect the source for accidental private data. For public photographs, treat GPS and unrestricted EXIF as private unless the user explicitly approves them.
- Preserve the photography original when requested. Create optimized web derivatives separately; do not silently replace the original with a compressed file.
- State the exact local files and intended remote purpose before any batch upload. Uploading changes an external repository and requires the user's authorization for that batch.

## Current phase-one workflow

Use the repo's `docs/ASSET-STRATEGY.md` for naming, source roles and presets. Run `scripts/imagebed/configure-studio-piclist.mjs inspect [work]` from the project root. Confirm GitHub, target repository, branch, path, independent ID and processing policy. Blog assets use the timestamp filename allocated before confirmation. Photography requires the prepared filename and an explicit work slug. Before running the bundled upload helper set `PICLIST_PICBED=github`, `PICLIST_CONFIG_NAME` to the matching Chinese preset, and for photography `PICLIST_WORK` to the confirmed work. Each externally written batch requires exact file and destination authorization. Human UI validation is still pending.

## Boundaries

- Never place a GitHub token in a command argument, source file, Markdown, commit, or terminal output.
- Do not call PicList's delete API without explicit confirmation of every target and a recovery assessment.
- Do not overwrite a stable public URL just to refresh an image; prefer a versioned filename when caches or historical content matter.
- If direct GitHub API access is later required, build it as a separate authenticated mode using an environment secret and minimum repository scope. Do not add it implicitly to this workflow.
