#!/usr/bin/env node
/**
 * cache_repo.mjs — Build a lightweight L1 Navigation Cache (MAP.md + DIARY.md)
 * for any worked-on repository WITHOUT duplicating raw source code.
 *
 * Usage:
 *   node scripts/cache_repo.mjs --repo "D:/path/to/repo" [--name my-app] [--local-cache] [--with-graphify]
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const BRAIN_ROOT = path.resolve(import.meta.dirname, '..');
const IGNORE_DIRS = new Set([
  '.git', 'node_modules', 'dist', 'build', '.next', '.turbo', '.venv', 'venv', '__pycache__', 'target', '.ai-cache', 'coverage',
]);
const MANIFEST_FILES = ['package.json', 'pyproject.toml', 'Cargo.toml', 'go.mod', 'README.md', 'docker-compose.yml', 'Dockerfile'];

function parseArgs(argv) {
  const opts = { localCache: false, withGraphify: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--repo' && argv[i + 1]) opts.repo = argv[++i];
    else if (a === '--name' && argv[i + 1]) opts.name = argv[++i];
    else if (a === '--local-cache') opts.localCache = true;
    else if (a === '--with-graphify') opts.withGraphify = true;
  }
  return opts;
}

function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9-_]+/g, '-').replace(/^-+|-+$/g, '') || 'project';
}

function getGitRemote(repoPath) {
  try {
    return execFileSync('git', ['-C', repoPath, 'remote', 'get-url', 'origin'], { encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
}

function detectStackAndCommands(repoPath) {
  const stack = [];
  const commands = [];

  const pkgPath = path.join(repoPath, 'package.json');
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      const deps = { ...pkg.dependencies, ...pkg.devDependencies };
      if (deps.next) stack.push('Next.js');
      if (deps.react) stack.push('React');
      if (deps.typescript) stack.push('TypeScript');
      if (!stack.length) stack.push('Node.js');
      for (const [k, v] of Object.entries(pkg.scripts || {})) {
        if (['dev', 'build', 'test', 'lint', 'typecheck'].includes(k)) {
          commands.push(`npm run ${k} (${v})`);
        }
      }
    } catch {
      stack.push('Node.js');
    }
  }

  if (fs.existsSync(path.join(repoPath, 'pyproject.toml'))) stack.push('Python');
  if (fs.existsSync(path.join(repoPath, 'Cargo.toml'))) stack.push('Rust');
  if (fs.existsSync(path.join(repoPath, 'go.mod'))) stack.push('Go');

  return {
    stack: stack.length ? stack.join(', ') : 'Inspect manifest',
    commands: commands.length ? commands.join(' | ') : 'Check project README / manifest',
  };
}

function scanTreeSummary(repoPath, maxDepth = 2) {
  const lines = [];
  function walk(dir, depth) {
    if (depth > maxDepth) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true })
      .filter((e) => !IGNORE_DIRS.has(e.name))
      .sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name));

    for (const entry of entries.slice(0, 25)) {
      const prefix = '  '.repeat(depth);
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        lines.push(`${prefix}- \`${entry.name}/\``);
        walk(full, depth + 1);
      } else if (depth === 0 || MANIFEST_FILES.includes(entry.name) || /^(index|main|app|server)\./i.test(entry.name)) {
        lines.push(`${prefix}- \`${entry.name}\``);
      }
    }
  }
  walk(repoPath, 0);
  return lines.join('\n');
}

function maybeRunGraphify(repoPath) {
  try {
    execFileSync('graphify', ['.'], { cwd: repoPath, stdio: 'inherit' });
    const reportPath = path.join(repoPath, 'graphify-out', 'GRAPH_REPORT.md');
    if (fs.existsSync(reportPath)) {
      return fs.readFileSync(reportPath, 'utf8').split(/\r?\n/).slice(0, 60).join('\n');
    }
  } catch (err) {
    console.warn(`Graphify skipped for target repo (${err.message}).`);
  }
  return '';
}

const opts = parseArgs(process.argv.slice(2));
if (!opts.repo) {
  console.error('Usage: node scripts/cache_repo.mjs --repo "<path>" [--name <slug>] [--local-cache] [--with-graphify]');
  process.exit(1);
}

const repoPath = path.resolve(opts.repo);
if (!fs.existsSync(repoPath)) {
  console.error(`Repository path not found: ${repoPath}`);
  process.exit(1);
}

const slug = slugify(opts.name || path.basename(repoPath));
const today = new Date().toISOString().slice(0, 10);
const remoteUrl = getGitRemote(repoPath);
const { stack, commands } = detectStackAndCommands(repoPath);
const treeSummary = scanTreeSummary(repoPath);
const graphReport = opts.withGraphify ? maybeRunGraphify(repoPath) : '';

const mapContent = `---
id: project-${slug}-map
type: project-cache
project: ${slug}
repo_url: ${remoteUrl || 'local-only'}
local_path: "${repoPath.replace(/\\/g, '/')}"
updated: ${today}
tags: [project-cache, l1-map]
---

# L1 Navigation Cache: \`${slug}\`

> Lightweight architectural radar. Never duplicate raw source code here.

## 1. Identity & Commands
- **Repository:** ${remoteUrl || repoPath}
- **Stack:** ${stack}
- **Commands:** ${commands}

## 2. Structural Map (Top-Level & Entry Points)
${treeSummary || '- *(empty)*'}

## 3. Architectural Invariants & Gotchas
- *Add key invariants discovered across sessions here.*

${graphReport ? `## 4. Graphify Summary (Auto-Extracted)\n\n${graphReport}\n` : ''}
## Links
- [[projects/${slug}/DIARY|Project Diary]]
- [[knowledge/MOCs/home|Home MOC]]
`;

const targetDir = path.join(BRAIN_ROOT, 'projects', slug);
fs.mkdirSync(targetDir, { recursive: true });
fs.writeFileSync(path.join(targetDir, 'MAP.md'), mapContent, 'utf8');

const diaryPath = path.join(targetDir, 'DIARY.md');
if (!fs.existsSync(diaryPath)) {
  fs.writeFileSync(
    diaryPath,
    `---
id: project-${slug}-diary
type: project-diary
project: ${slug}
updated: ${today}
tags: [project-cache, diary]
---

# Project DIARY: \`${slug}\`

| Date | Summary | Outcome | Open Loops | Session Link |
| :--- | :--- | :--- | :--- | :--- |
| ${today} | Initialized L1 navigation cache | Done | Run first working session | [[diary/TIMELINE\\|Master Timeline]] |
`,
    'utf8'
  );
}

if (opts.localCache) {
  const localCacheDir = path.join(repoPath, '.ai-cache');
  fs.mkdirSync(localCacheDir, { recursive: true });
  fs.writeFileSync(path.join(localCacheDir, 'MAP.md'), mapContent, 'utf8');
  console.log(`Wrote target-local cache: ${path.join(localCacheDir, 'MAP.md')}`);
}

execFileSync(process.execPath, [path.join(BRAIN_ROOT, 'scripts', 'sync_brain.mjs')], { stdio: 'inherit' });
console.log(`Cached project '${slug}' at projects/${slug}/MAP.md`);
