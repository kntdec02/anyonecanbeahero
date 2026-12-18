import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { z } from 'zod';
import { handleRequest } from './core.mjs';

export const ORIGIN = 'https://anyonecanbeahero-brain-gateway.kntdec02.workers.dev';
export const RESOURCE = ORIGIN + '/mcp';
export const SCOPE = 'brain:access';
const project = z.string().regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/);
const sha = z.string().regex(/^[a-f0-9]{40}$/i);
const expected = sha.nullable();
const text = z.string().min(1);
const optionalText = z.string().optional();
const internal = async (env, route, method, args) => {
  const url = new URL(route, ORIGIN);
  if (method === 'GET') for (const [key, value] of Object.entries(args)) {
    if (value !== undefined) url.searchParams.set(key, value);
  }
  const response = await handleRequest(new Request(url, {
    method, headers: { authorization: 'Bearer ' + env.GATEWAY_API_KEY, 'content-type': 'application/json' },
    ...(method === 'POST' ? { body: JSON.stringify(args) } : {})
  }), env);
  const data = await response.json();
  return { content: [{ type: 'text', text: JSON.stringify(data) }],
    structuredContent: data, ...(response.ok ? {} : { isError: true }) };
};
export function createBrainServer(env) {
  const server = new McpServer({ name: 'anyonecanbeahero-brain', version: '2.1.0' });
  function tool(name, title, description, route, method, schema, destructive = false) {
    const read = method === 'GET';
    server.registerTool(name, {
      title, description, inputSchema: schema,
      annotations: { readOnlyHint: read, destructiveHint: destructive, openWorldHint: false, idempotentHint: read || name === 'logDiary' }
    }, args => internal(env, route, method, args));
  }
  tool('bootBrain', 'Boot Brain', 'Load Brain instructions and the active repository diary. Run on first turn or project switch. Defaults to Brain.', '/boot', 'GET', { project: project.optional() });
  tool('listBrainTree', 'List memory paths', 'List Brain memory or an allowlisted repository’s local cache paths with commit provenance.', '/tree', 'GET', { project: project.optional(), prefix: optionalText });
  tool('readNote', 'Read memory note', 'Read a note from Brain or an allowlisted repository’s .ai-cache/ with pinned provenance.', '/note', 'GET', { path: text, project: project.optional() });
  tool('getProjectCache', 'Get project cache', 'Retrieve map, freshness, source provenance and local diary for the exact allowlisted repository.', '/cache', 'GET', { project });
  tool('logDiary', 'Append diary entry', 'Append an idempotent repository-local session entry. Use a stable date and slug; never mirror project diaries.', '/diary', 'POST', {
    project, date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), slug: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,79}$/), title: text, outcome: text,
    goal: text, what_happened: text, decisions: optionalText, errors: optionalText, open_loops: optionalText,
    context_loaded: z.array(text).optional(), promotions: z.array(text).optional()
  });
  tool('upsertKnowledge', 'Save Brain knowledge', 'Create or replace a Brain knowledge/raw/skills note. Read current SHA first; use null only for creation. Never store secrets.', '/knowledge', 'POST', {
    path: text, content: text, expected_sha: expected, commit_message: optionalText
  }, true);
  tool('upsertProjectCache', 'Refresh project map', 'Atomically refresh the exact repository’s local navigation map and metadata with observed source commit, evidence paths and expected map SHA.', '/cache', 'POST', {
    project, map_content: text, source_commit: sha, evidence_paths: z.array(text).min(1).max(100), expected_sha: expected
  }, true);
  return server;
}
export async function serveMcp(request, env) {
  if (new URL(request.url).pathname !== '/mcp') return new Response('Not found', {status:404});
  // MCP clients may omit Origin. Browser callers must have a trusted origin.
  const origin = request.headers.get('origin');
  if (origin !== null && origin !== 'https://chatgpt.com' && origin !== ORIGIN)
    return new Response('Forbidden origin', {status:403});
  const server = createBrainServer(env);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, enableJsonResponse: true, maxRequestBodySize: 262144
  });
  await server.connect(transport);
  return transport.handleRequest(request);
}
