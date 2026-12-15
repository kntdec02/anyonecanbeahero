/**
 * Stateless Brain Gateway Core (Web-Standard Fetch + Crypto)
 * Works identically on Cloudflare Workers, Vercel Functions, and Node.js 20+.
 * Uses GitHub as the sole database (zero external DB needed).
 */

const WRITE_ROOTS = ['diary/', 'knowledge/', 'projects/', 'raw/', 'skills/'];
const DEFAULT_OWNER = 'kntdec02';
const DEFAULT_REPO = 'anyonecanbeahero';
const DEFAULT_BRANCH = 'main';

class BadRequestError extends Error {}

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'authorization, content-type',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
    },
  });
}

function encodeBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function decodeBase64Utf8(b64) {
  const binary = atob(b64.replace(/\s+/g, ''));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function timingSafeEqualStr(a, b) {
  const enc = new TextEncoder();
  const ab = enc.encode(a || '');
  const bb = enc.encode(b || '');
  if (ab.length !== bb.length || ab.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0;
}

function normalizeSafePath(input, { requireWriteScope = false } = {}) {
  const clean = String(input || '')
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\/+/, '');
  if (!clean || clean.includes('..') || clean.startsWith('.git/') || clean.includes('\0')) {
    throw new BadRequestError(`Invalid path: ${input}`);
  }
  if (requireWriteScope && !WRITE_ROOTS.some((prefix) => clean.startsWith(prefix))) {
    throw new BadRequestError(`Write restricted to ${WRITE_ROOTS.join(', ')} (got: ${clean})`);
  }
  return clean;
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'entry';
}

function escapePipe(value) {
  return String(value ?? '-').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

function getRepoConfig(env) {
  return {
    owner: env.GITHUB_OWNER || DEFAULT_OWNER,
    repo: env.GITHUB_REPO || DEFAULT_REPO,
    branch: env.GITHUB_BRANCH || DEFAULT_BRANCH,
    token: env.GITHUB_TOKEN,
  };
}

async function ghFetch(cfg, apiPath, init = {}) {
  if (!cfg.token) throw new Error('Server misconfigured: missing GITHUB_TOKEN');
  const res = await fetch(`https://api.github.com${apiPath}`, {
    ...init,
    headers: {
      authorization: `Bearer ${cfg.token}`,
      accept: 'application/vnd.github+json',
      'user-agent': 'anyonecanbeahero-brain-gateway/1.0',
      'x-github-api-version': '2022-11-28',
      ...(init.headers || {}),
    },
  });
  return res;
}

async function readRepoFile(cfg, filePath) {
  const safePath = normalizeSafePath(filePath);
  const encodedPath = safePath.split('/').map(encodeURIComponent).join('/');
  const res = await ghFetch(cfg, `/repos/${cfg.owner}/${cfg.repo}/contents/${encodedPath}?ref=${encodeURIComponent(cfg.branch)}`);
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`GitHub read failed (${res.status}) for ${safePath}: ${await res.text()}`);
  }
  const data = await res.json();
  return {
    path: data.path,
    sha: data.sha,
    content: decodeBase64Utf8(data.content || ''),
  };
}

async function writeRepoFile(cfg, filePath, content, message, existingSha = undefined) {
  const safePath = normalizeSafePath(filePath, { requireWriteScope: true });
  const encodedPath = safePath.split('/').map(encodeURIComponent).join('/');
  let sha = existingSha;
  if (sha === undefined) {
    const existing = await readRepoFile(cfg, safePath);
    sha = existing?.sha;
  }
  const body = {
    message,
    content: encodeBase64Utf8(content),
    branch: cfg.branch,
    ...(sha ? { sha } : {}),
  };
  const res = await ghFetch(cfg, `/repos/${cfg.owner}/${cfg.repo}/contents/${encodedPath}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`GitHub write failed (${res.status}) for ${safePath}: ${await res.text()}`);
  }
  const result = await res.json();
  return {
    path: result.content?.path || safePath,
    sha: result.content?.sha,
    commit: result.commit?.sha,
  };
}

async function listRepoTree(cfg, prefix = '') {
  const res = await ghFetch(cfg, `/repos/${cfg.owner}/${cfg.repo}/git/trees/${encodeURIComponent(cfg.branch)}?recursive=1`);
  if (!res.ok) throw new Error(`GitHub tree failed (${res.status})`);
  const data = await res.json();
  const cleanPrefix = prefix ? normalizeSafePath(prefix) : '';
  return (data.tree || [])
    .filter((item) => item.type === 'blob' && (!cleanPrefix || item.path.startsWith(cleanPrefix)))
    .map((item) => item.path);
}

function prependTimelineRow(timelineMd, rowLine) {
  const marker = '<!-- SYNC:TIMELINE_START -->';
  const idx = timelineMd.indexOf(marker);
  if (idx === -1) return `${timelineMd.trimEnd()}\n${rowLine}\n`;
  const lines = timelineMd.split(/\r?\n/);
  const markerLineIdx = lines.findIndex((l) => l.includes(marker));
  // Insert right after header + separator lines (2 lines after marker)
  const insertAt = Math.min(markerLineIdx + 3, lines.length);
  const filtered = lines.filter((l) => !l.includes('*No sessions logged yet*'));
  const adjustedIdx = Math.min(insertAt, filtered.length);
  filtered.splice(adjustedIdx, 0, rowLine);
  return filtered.join('\n');
}

export async function handleRequest(request, env) {
  if (request.method === 'OPTIONS') return json({ ok: true });

  const url = new URL(request.url);
  if (url.pathname === '/health') {
    return json({ ok: true, service: 'anyonecanbeahero-brain-gateway' });
  }

  const expectedKey = env.GATEWAY_API_KEY;
  if (!expectedKey) {
    return json({ error: 'Server misconfigured: missing GATEWAY_API_KEY' }, 500);
  }
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!timingSafeEqualStr(token, expectedKey)) {
    return json({ error: 'Unauthorized' }, 401);
  }

  const cfg = getRepoConfig(env);

  try {
    if (request.method === 'GET' && url.pathname === '/boot') {
      const [boot, index, timeline] = await Promise.all([
        readRepoFile(cfg, 'BOOT.md'),
        readRepoFile(cfg, 'INDEX.md'),
        readRepoFile(cfg, 'diary/TIMELINE.md'),
      ]);
      const timelineLines = (timeline?.content || '').split(/\r?\n/).slice(0, 30).join('\n');
      return json({
        boot: boot?.content || '',
        index: index?.content || '',
        timeline_recent: timelineLines,
      });
    }

    if (request.method === 'GET' && url.pathname === '/tree') {
      const prefix = url.searchParams.get('prefix') || '';
      const files = await listRepoTree(cfg, prefix);
      return json({ prefix, count: files.length, files });
    }

    if (request.method === 'GET' && url.pathname === '/note') {
      const filePath = url.searchParams.get('path');
      if (!filePath) return json({ error: 'Missing required query param: path' }, 400);
      const file = await readRepoFile(cfg, filePath);
      if (!file) return json({ error: `Not found: ${filePath}` }, 404);
      return json(file);
    }

    if (request.method === 'POST' && url.pathname === '/diary') {
      const body = await request.json();
      const date = (body.date || new Date().toISOString().slice(0, 10)).trim();
      const slug = slugify(body.slug || body.title || 'session');
      const title = String(body.title || slug).trim();
      const project = String(body.project || 'general').trim();
      const outcome = String(body.outcome || 'Done').trim();
      const decisions = String(body.decisions || '-').trim();
      const openLoops = String(body.open_loops || '-').trim();

      const sessionPath = `diary/sessions/${date}_${slug}.md`;
      const sessionRelNoExt = sessionPath.replace(/\.md$/, '');
      const md = `---
id: ${date}_${slug}
date: ${date}
project: ${project}
outcome: ${outcome}
decisions: "${decisions.replace(/"/g, '\\"')}"
open_loops: "${openLoops.replace(/"/g, '\\"')}"
tags: [diary]
---

# Session: ${title}

## Goal
${body.goal || '-'}

## Context Loaded
${Array.isArray(body.context_loaded) ? body.context_loaded.map((c) => `- ${c}`).join('\n') : body.context_loaded || '-'}

## What Happened
${body.what_happened || '-'}

## Decisions & Rationale
${decisions}

## Errors / Anti-Patterns
${body.errors || '- None reported.'}

## Open Loops / Next Steps
${openLoops}

## Candidate Knowledge Promotions
${Array.isArray(body.promotions) ? body.promotions.map((p) => `- ${p}`).join('\n') : body.promotions || '- None yet.'}
`;
      const sessionCommit = await writeRepoFile(cfg, sessionPath, md, `diary(${project}): log ${date} ${slug}`);

      const timelineFile = await readRepoFile(cfg, 'diary/TIMELINE.md');
      const row = `| ${escapePipe(date)} | [[${sessionRelNoExt}\\|${escapePipe(title)}]] | \`${escapePipe(project)}\` | ${escapePipe(outcome)} | ${escapePipe(decisions)} | ${escapePipe(openLoops)} |`;
      const updatedTimeline = prependTimelineRow(timelineFile?.content || '', row);
      const timelineCommit = await writeRepoFile(
        cfg,
        'diary/TIMELINE.md',
        updatedTimeline,
        `diary(${project}): update TIMELINE for ${date}_${slug}`,
        timelineFile?.sha
      );

      // Mirror into L1 project diary if that project cache exists
      let projectDiaryCommit = null;
      const projSlug = slugify(project);
      const projDiaryPath = `projects/${projSlug}/DIARY.md`;
      const projDiary = await readRepoFile(cfg, projDiaryPath);
      if (projDiary) {
        const projRow = `| ${escapePipe(date)} | ${escapePipe(title)} | ${escapePipe(outcome)} | ${escapePipe(openLoops)} | [[${sessionRelNoExt}\\|Session]] |`;
        const nextProjDiary = `${projDiary.content.trimEnd()}\n${projRow}\n`;
        projectDiaryCommit = await writeRepoFile(
          cfg,
          projDiaryPath,
          nextProjDiary,
          `diary(${projSlug}): mirror session ${date}_${slug}`,
          projDiary.sha
        );
      }

      return json({
        ok: true,
        session: sessionCommit,
        timeline: timelineCommit,
        project_diary: projectDiaryCommit,
      });
    }

    if (request.method === 'POST' && url.pathname === '/knowledge') {
      const body = await request.json();
      const targetPath = normalizeSafePath(body.path, { requireWriteScope: true });
      if (!targetPath.startsWith('knowledge/') && !targetPath.startsWith('raw/') && !targetPath.startsWith('skills/')) {
        return json({ error: 'Knowledge writes must target knowledge/, raw/, or skills/' }, 400);
      }
      if (!body.content) return json({ error: 'Missing required field: content' }, 400);
      const result = await writeRepoFile(
        cfg,
        targetPath,
        body.content,
        body.commit_message || `knowledge: upsert ${targetPath}`
      );
      return json({ ok: true, ...result });
    }

    if (request.method === 'GET' && url.pathname === '/cache') {
      const project = slugify(url.searchParams.get('project') || '');
      if (!project) return json({ error: 'Missing required query param: project' }, 400);
      const [mapFile, diaryFile] = await Promise.all([
        readRepoFile(cfg, `projects/${project}/MAP.md`),
        readRepoFile(cfg, `projects/${project}/DIARY.md`),
      ]);
      if (!mapFile && !diaryFile) {
        return json({ found: false, project, message: 'No L1 cache found yet for this project.' }, 404);
      }
      return json({
        found: true,
        project,
        map: mapFile?.content || '',
        diary: diaryFile?.content || '',
      });
    }

    if (request.method === 'POST' && url.pathname === '/cache') {
      const body = await request.json();
      const project = slugify(body.project || '');
      if (!project || !body.map_content) {
        return json({ error: 'Missing required fields: project, map_content' }, 400);
      }
      const mapResult = await writeRepoFile(
        cfg,
        `projects/${project}/MAP.md`,
        body.map_content,
        `cache(${project}): update L1 MAP.md`
      );
      const diaryPath = `projects/${project}/DIARY.md`;
      const existingDiary = await readRepoFile(cfg, diaryPath);
      let diaryResult = null;
      if (!existingDiary) {
        const today = new Date().toISOString().slice(0, 10);
        const initialDiary = `---
id: project-${project}-diary
type: project-diary
project: ${project}
updated: ${today}
tags: [project-cache, diary]
---

# Project DIARY: \`${project}\`

| Date | Summary | Outcome | Open Loops | Session Link |
| :--- | :--- | :--- | :--- | :--- |
| ${today} | Initialized L1 navigation cache | Done | First session pending | [[diary/TIMELINE\\|Master Timeline]] |
`;
        diaryResult = await writeRepoFile(cfg, diaryPath, initialDiary, `cache(${project}): init DIARY.md`);
      }
      return json({ ok: true, project, map: mapResult, diary: diaryResult });
    }

    return json({ error: `Route not found: ${request.method} ${url.pathname}` }, 404);
  } catch (err) {
    const status = err instanceof BadRequestError ? 400 : 500;
    return json({ error: err.message || 'Internal error' }, status);
  }
}
