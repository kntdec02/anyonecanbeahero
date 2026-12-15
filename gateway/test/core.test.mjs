import test from 'node:test';
import assert from 'node:assert/strict';
import { handleRequest } from '../src/core.mjs';

const ENV = {
  GATEWAY_API_KEY: 'test-secret-key',
  GITHUB_TOKEN: 'ghp_test_token',
  GITHUB_OWNER: 'kntdec02',
  GITHUB_REPO: 'anyonecanbeahero',
  GITHUB_BRANCH: 'main',
};

function makeMockGitHubFetch(initialFiles) {
  const store = new Map();
  for (const [k, v] of Object.entries(initialFiles)) {
    store.set(k, { content: v, sha: `sha_${k}` });
  }

  return async (url, init = {}) => {
    const u = new URL(url);
    const match = u.pathname.match(/^\/repos\/[^/]+\/[^/]+\/contents\/(.+)$/);
    if (match) {
      const filePath = decodeURIComponent(match[1]);
      if (!init.method || init.method === 'GET') {
        const found = store.get(filePath);
        if (!found) return new Response('Not Found', { status: 404 });
        return new Response(
          JSON.stringify({
            path: filePath,
            sha: found.sha,
            content: Buffer.from(found.content, 'utf8').toString('base64'),
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      if (init.method === 'PUT') {
        const body = JSON.parse(init.body);
        const decoded = Buffer.from(body.content, 'base64').toString('utf8');
        const newSha = `sha_${Date.now()}_${filePath}`;
        store.set(filePath, { content: decoded, sha: newSha });
        return new Response(
          JSON.stringify({ content: { path: filePath, sha: newSha }, commit: { sha: 'commit_123' } }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
    }
    if (u.pathname.includes('/git/trees/')) {
      return new Response(
        JSON.stringify({ tree: [...store.keys()].map((p) => ({ type: 'blob', path: p })) }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    return new Response('Unhandled mock route', { status: 500 });
  };
}

test('health endpoint is public', async () => {
  const res = await handleRequest(new Request('http://localhost/health'), ENV);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
});

test('protected endpoints reject missing or invalid bearer token', async () => {
  const res = await handleRequest(new Request('http://localhost/boot'), ENV);
  assert.equal(res.status, 401);
});

test('/boot returns BOOT.md, INDEX.md, and TIMELINE.md', async () => {
  const origFetch = globalThis.fetch;
  globalThis.fetch = makeMockGitHubFetch({
    'BOOT.md': '# BOOT',
    'INDEX.md': '# INDEX',
    'diary/TIMELINE.md': '# TIMELINE\n<!-- SYNC:TIMELINE_START -->\n| Date | Session |\n| :--- | :--- |\n<!-- SYNC:TIMELINE_END -->',
  });
  try {
    const res = await handleRequest(
      new Request('http://localhost/boot', { headers: { authorization: 'Bearer test-secret-key' } }),
      ENV
    );
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.boot, '# BOOT');
    assert.equal(body.index, '# INDEX');
    assert.match(body.timeline_recent, /TIMELINE/);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('/diary logs session, prepends TIMELINE.md, and mirrors project DIARY.md', async () => {
  const origFetch = globalThis.fetch;
  const storeRef = {
    'diary/TIMELINE.md':
      '<!-- SYNC:TIMELINE_START -->\n| Date | Session | Project | Outcome | Key Decisions | Open Loops |\n| :--- | :--- | :--- | :--- | :--- | :--- |\n<!-- SYNC:TIMELINE_END -->',
    'projects/my-app/DIARY.md': '| Date | Summary | Outcome | Open Loops | Session Link |\n| :--- | :--- | :--- | :--- | :--- |\n',
  };
  globalThis.fetch = makeMockGitHubFetch(storeRef);

  try {
    const res = await handleRequest(
      new Request('http://localhost/diary', {
        method: 'POST',
        headers: {
          authorization: 'Bearer test-secret-key',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          date: '2026-12-15',
          slug: 'auth-fix',
          title: 'Auth Fix',
          project: 'my-app',
          outcome: 'Done',
          decisions: 'Rotated JWT secret',
          open_loops: 'Monitor prod logs',
          goal: 'Fix 401 loop',
          what_happened: 'Identified clock skew.',
        }),
      }),
      ENV
    );
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.session.path, 'diary/sessions/2026-12-15_auth-fix.md');
    assert.equal(data.project_diary.path, 'projects/my-app/DIARY.md');

    const tlRes = await handleRequest(
      new Request('http://localhost/note?path=diary/TIMELINE.md', {
        headers: { authorization: 'Bearer test-secret-key' },
      }),
      ENV
    );
    const tl = await tlRes.json();
    assert.match(tl.content, /2026-12-15_auth-fix/);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('/knowledge blocks writes outside allowed memory directories', async () => {
  const res = await handleRequest(
    new Request('http://localhost/knowledge', {
      method: 'POST',
      headers: {
        authorization: 'Bearer test-secret-key',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ path: 'gateway/src/core.mjs', content: 'pwned' }),
    }),
    ENV
  );
  assert.equal(res.status, 400);
});

test('/cache creates L1 MAP.md + DIARY.md and reads them back', async () => {
  const origFetch = globalThis.fetch;
  globalThis.fetch = makeMockGitHubFetch({});
  try {
    const postRes = await handleRequest(
      new Request('http://localhost/cache', {
        method: 'POST',
        headers: {
          authorization: 'Bearer test-secret-key',
          'content-type': 'application/json',
        },
        body: JSON.stringify({ project: 'demo-repo', map_content: '# Demo Map' }),
      }),
      ENV
    );
    assert.equal(postRes.status, 200);
    const postBody = await postRes.json();
    assert.equal(postBody.map.path, 'projects/demo-repo/MAP.md');
    assert.equal(postBody.diary.path, 'projects/demo-repo/DIARY.md');

    const getRes = await handleRequest(
      new Request('http://localhost/cache?project=demo-repo', {
        headers: { authorization: 'Bearer test-secret-key' },
      }),
      ENV
    );
    assert.equal(getRes.status, 200);
    const getBody = await getRes.json();
    assert.equal(getBody.map, '# Demo Map');
    assert.match(getBody.diary, /Project DIARY/);
  } finally {
    globalThis.fetch = origFetch;
  }
});
