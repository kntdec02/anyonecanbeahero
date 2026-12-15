# Legacy diary migration

The Brain Genesis entry was migrated into `.ai-cache/diary/0001.md` with its original Markdown preserved. No other project sessions or caches existed in the Brain at migration time.

For additional legacy entries, use `node scripts/migrate_diary.mjs --source /path/to/legacy/sessions --legacy-project old-slug --project owner/repo` to dry-run a strict project mapping. Add `--apply` to send entries through the configured v2 gateway (`BRAIN_GATEWAY_URL`, `BRAIN_GATEWAY_KEY` environment variables). Use a trusted HTTPS gateway. The tool preserves original text and stable ID, retries safely, and stops on errors. Review the destination's visibility and remove confidential data before applying. Verify the target index/page and commits before removing old mirrors. No deletion is automatic; external history is never copied into the Brain.
