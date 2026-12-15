#!/usr/bin/env node
/**
 * sync_brain.mjs — Validate ObsiGraICM links/frontmatter, rebuild diary/TIMELINE.md
 * and INDEX.md project links, and optionally invoke Graphify.
 *
 * Usage:
 *   node scripts/sync_brain.mjs           # Sync TIMELINE.md & INDEX.md + validate
 *   node scripts/sync_brain.mjs --check   # CI check only (fails if out of sync)
 *   node scripts/sync_brain.mjs --graphify # Also run `graphify . --obsidian` if installed
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = new Set(process.argv.slice(2));
const CHECK_ONLY = args.has('--check');
const RUN_GRAPHIFY = args.has('--graphify');

const IGNORE_DIRS = new Set(['.git', '.obsidian', 'node_modules', 'graphify-out', 'gateway', '.wrangler', '.vercel']);
const TEMPLATE_FILES = new Set([
  'templates/session-log.md',
  'templates/adr.md',
  'knowledge/postmortems/_template.md',
]);

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function walkMarkdown(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkMarkdown(full, results);
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      results.push(full);
    }
  }
  return results;
}

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const data = {};
  for (const rawLine of match[1].split(/\r?\n/)) {
    const idx = rawLine.indexOf(':');
    if (idx === -1) continue;
    const key = rawLine.slice(0, idx).trim();
    let val = rawLine.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    data[key] = val;
  }
  return data;
}

function stripCodeBlocks(text) {
  return text.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]+`/g, '');
}

function escapePipe(value) {
  return String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

function replaceMarkedSection(content, startMarker, endMarker, body) {
  const startIdx = content.indexOf(startMarker);
  const endIdx = content.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(`Missing sync markers: ${startMarker} / ${endMarker}`);
  }
  const before = content.slice(0, startIdx + startMarker.length);
  const after = content.slice(endIdx);
  return `${before}\n${body.trimEnd()}\n${after}`;
}

function syncTimeline(errors) {
  const sessionsDir = path.join(ROOT, 'diary', 'sessions');
  const sessionFiles = fs.existsSync(sessionsDir)
    ? fs.readdirSync(sessionsDir).filter((f) => f.endsWith('.md')).sort().reverse()
    : [];

  const rows = [];
  for (const file of sessionFiles) {
    const full = path.join(sessionsDir, file);
    const content = fs.readFileSync(full, 'utf8');
    const fm = parseFrontmatter(content);
    const relNoExt = `diary/sessions/${file.replace(/\.md$/, '')}`;
    if (!fm || !fm.date || !fm.project || !fm.outcome) {
      errors.push(`Invalid frontmatter in ${relNoExt}.md (requires date, project, outcome)`);
      continue;
    }
    const h1Match = content.match(/^#\s+(?:Session:\s*)?(.+)$/m);
    const label = h1Match ? h1Match[1].trim() : file.replace(/\.md$/, '');
    rows.push(
      `| ${escapePipe(fm.date)} | [[${relNoExt}\\|${escapePipe(label)}]] | \`${escapePipe(fm.project)}\` | ${escapePipe(fm.outcome)} | ${escapePipe(fm.decisions || '-')} | ${escapePipe(fm.open_loops || '-')} |`
    );
  }

  const table = [
    '| Date | Session | Project | Outcome | Key Decisions | Open Loops |',
    '| :--- | :--- | :--- | :--- | :--- | :--- |',
    ...(rows.length ? rows : ['| - | *No sessions logged yet* | - | - | - | - |']),
  ].join('\n');

  const timelinePath = path.join(ROOT, 'diary', 'TIMELINE.md');
  const current = fs.readFileSync(timelinePath, 'utf8');
  const next = replaceMarkedSection(current, '<!-- SYNC:TIMELINE_START -->', '<!-- SYNC:TIMELINE_END -->', table);

  if (current !== next) {
    if (CHECK_ONLY) {
      errors.push('diary/TIMELINE.md is out of sync with diary/sessions/. Run `node scripts/sync_brain.mjs`.');
    } else {
      fs.writeFileSync(timelinePath, next, 'utf8');
      console.log(`Updated diary/TIMELINE.md (${rows.length} session(s)).`);
    }
  }
}

function syncProjectsIndex(errors) {
  const projectsDir = path.join(ROOT, 'projects');
  const entries = fs.existsSync(projectsDir)
    ? fs
        .readdirSync(projectsDir, { withFileTypes: true })
        .filter((d) => d.isDirectory() && d.name !== '_template' && fs.existsSync(path.join(projectsDir, d.name, 'MAP.md')))
        .map((d) => d.name)
        .sort()
    : [];

  const lines = entries.length
    ? entries.map((slug) => `- [[projects/${slug}/MAP|${slug}]] — [[projects/${slug}/DIARY|Project Diary]]`)
    : ['- *No active project caches yet — run `node scripts/cache_repo.mjs` to add one.*'];

  const indexPath = path.join(ROOT, 'INDEX.md');
  const current = fs.readFileSync(indexPath, 'utf8');
  const next = replaceMarkedSection(current, '<!-- SYNC:PROJECTS_START -->', '<!-- SYNC:PROJECTS_END -->', lines.join('\n'));

  if (current !== next) {
    if (CHECK_ONLY) {
      errors.push('INDEX.md project list is out of sync with projects/. Run `node scripts/sync_brain.mjs`.');
    } else {
      fs.writeFileSync(indexPath, next, 'utf8');
      console.log(`Updated INDEX.md (${entries.length} active project cache(s)).`);
    }
  }
}

function validateVault(errors) {
  const mdFiles = walkMarkdown(ROOT);
  const byRelNoExt = new Set();
  const byBaseNoExt = new Set();

  for (const file of mdFiles) {
    const rel = toPosix(path.relative(ROOT, file));
    const relNoExt = rel.replace(/\.md$/, '');
    const baseNoExt = path.basename(file, '.md');
    byRelNoExt.add(relNoExt);
    byBaseNoExt.add(baseNoExt);
  }

  for (const file of mdFiles) {
    const rel = toPosix(path.relative(ROOT, file));
    if (TEMPLATE_FILES.has(rel) || rel.startsWith('prompts/')) continue;

    const raw = fs.readFileSync(file, 'utf8');
    const fm = parseFrontmatter(raw);
    if ((rel.startsWith('skills/') && rel.endsWith('/SKILL.md')) && (!fm || !fm.name || !fm.description)) {
      errors.push(`Skill missing frontmatter (name, description): ${rel}`);
    }

    const body = stripCodeBlocks(raw);
    const linkRe = /\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]/g;
    let match;
    while ((match = linkRe.exec(body)) !== null) {
      const target = match[1].trim().replace(/\\$/g, '').replace(/\.md$/, '');
      if (!target || target.includes('{{') || target.includes('YYYY-MM-DD') || target.includes('<')) continue;
      if (!byRelNoExt.has(target) && !byBaseNoExt.has(target)) {
        errors.push(`Broken wikilink [[${target}]] in ${rel}`);
      }
    }
  }
}

function runGraphify() {
  try {
    execFileSync('graphify', ['.', '--obsidian', '--obsidian-dir', '.'], {
      cwd: ROOT,
      stdio: 'inherit',
    });
  } catch (err) {
    console.warn(`Graphify skipped or failed (${err.message}). Install with: uv tool install graphifyy`);
  }
}

const errors = [];
syncTimeline(errors);
syncProjectsIndex(errors);
validateVault(errors);

if (RUN_GRAPHIFY && !CHECK_ONLY) {
  runGraphify();
}

if (errors.length > 0) {
  console.error('Brain validation failed:');
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log('Brain sync & validation passed.');
