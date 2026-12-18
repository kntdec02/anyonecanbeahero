import { OAuthProvider, insufficientScope } from '@cloudflare/workers-oauth-provider';
import { handleRequest } from './core.mjs';
import { ORIGIN, RESOURCE, SCOPE, serveMcp } from './mcp.mjs';

const OWNER = 'brain-owner';
const enc = new TextEncoder();
const hash = async value => {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(value)));
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
};
const constantEqual = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
};
const escape = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function configured(env) {
  return !!env.OAUTH_KV && typeof env.MCP_OWNER_KEY === 'string' && env.MCP_OWNER_KEY.length >= 32 &&
    !!env.GATEWAY_API_KEY && env.MCP_OWNER_KEY !== env.GATEWAY_API_KEY && !!env.GITHUB_TOKEN;
}
function allowedRedirect(uri) {
  // Stable callback and callback-ID-specific fallback are both OpenAI-documented.
  const u = new URL(uri);
  return u.origin === 'https://chatgpt.com' && !u.username && !u.password && !u.search && !u.hash &&
    (u.pathname === '/connector_platform_oauth_redirect' || /^\/connector\/oauth\/[A-Za-z0-9_-]+$/.test(u.pathname));
}
function safeHeaders(headers = new Headers()) {
  headers.set('Cache-Control', 'no-store');
  headers.set('Content-Security-Policy', "default-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('X-Frame-Options', 'DENY');
  return headers;
}
const fail = (message, status = 400) => new Response(message, {
  status, headers: safeHeaders(new Headers({'Content-Type':'text/plain; charset=utf-8'}))
});
function consentHtml(details, handle) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Connect Brain OS</title><h1>Connect Brain OS</h1>
<p>Client: <strong>${escape(details.clientName)}</strong></p>
<p>Verified client domain: ${escape(details.clientDomain || 'Not verified by metadata')}</p>
<p>Redirect host: <strong>${escape(details.redirectHost)}</strong></p>
<p>Access: read and write Brain knowledge, repository-local diaries and allowlisted maps. Requested scopes: ${escape(details.scope.join(', ') || '(default)')}.</p>
<p>Only approve if you initiated this connection from your ChatGPT account.</p>
<form method="post" action="/authorize">
<input type="hidden" name="handle" value="${escape(handle)}">
<label>Brain MCP sign-in key <input type="password" name="owner_key" autocomplete="current-password" maxlength="256"></label>
<button name="decision" value="approve">Authorize Brain access</button>
<button name="decision" value="deny">Deny</button>
</form></html>`;
}
export async function authorize(request, env) {
  const oauth = env.OAUTH_PROVIDER;
  try {
    if (request.method === 'GET') {
      // Reject other callback destinations before any approval or credential entry.
      const callback = new URL(request.url).searchParams.get('redirect_uri');
      if (!callback || !allowedRedirect(callback)) return fail('Only ChatGPT callbacks are supported.', 403);
      const authRequest = await oauth.parseAuthRequest(request);
      if (authRequest.codeChallengeMethod !== 'S256' || !authRequest.codeChallenge)
        return fail('S256 PKCE is required.',400);
      const details = await oauth.describeConsent(authRequest);
      if (details.scope.some(scope => scope !== SCOPE && scope !== 'offline_access'))
        return fail('Unsupported requested scope.', 403);
      const consent = await oauth.beginConsent(authRequest);
      const headers = safeHeaders(consent.headers);
      headers.set('Content-Type', 'text/html; charset=utf-8');
      // A native form POST under no-referrer serializes its Origin as null.
      // Send only the origin, never the OAuth query; retain exact-origin CSRF checks.
      headers.set('Referrer-Policy', 'strict-origin');
      return new Response(consentHtml(details, consent.handle), {headers});
    }
    if (request.method !== 'POST') return fail('Method not allowed', 405);
    if (request.headers.get('origin') !== ORIGIN) return fail('Forbidden origin', 403);
    if (!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded') ||
        Number(request.headers.get('content-length') || 0) > 8192) return fail('Invalid consent form', 400);
    const raw = await request.text();
    if (raw.length > 8192) return fail('Invalid consent form', 400);
    const form = new URLSearchParams(raw), handle = form.get('handle') || '';
    if (form.get('decision') === 'deny') {
      const denied = await oauth.denyConsent(request, handle);
      return new Response(null, {status:302, headers:safeHeaders(denied.headers)});
    }
    if (form.get('decision') !== 'approve') return fail('Invalid decision');
    const supplied = form.get('owner_key') || '';
    const stamp = await hash(env.MCP_OWNER_KEY);
    if (supplied.length > 256 || !constantEqual(await hash(supplied), stamp))
      return fail('Sign-in failed. Return to ChatGPT and start the connection again.', 401);
    const approved = await oauth.approveConsent(request, handle, {scope:[SCOPE]});
    if (!allowedRedirect(approved.request.redirectUri)) return fail('Invalid callback', 403);
    const {redirectTo} = await oauth.completeAuthorization({
      request:approved.request, userId:OWNER, metadata:{}, scope:[SCOPE], props:{userId:OWNER, stamp}
    });
    const headers = safeHeaders(approved.headers);
    headers.set('Location', redirectTo);
    return new Response(null, {status:302, headers});
  } catch {
    // Never reflect raw exceptions, tokens, form data, or redirect URLs.
    return fail('Authorization could not be completed. Restart the connection from ChatGPT.', 400);
  }
}
const oauth = new OAuthProvider({
  apiRoute: '/mcp',
  apiHandler: {
    async fetch(request, env, ctx) {
      if (!ctx.auth?.scope?.includes(SCOPE)) return insufficientScope(ctx.auth, [SCOPE]);
      if (ctx.props?.userId !== OWNER || !constantEqual(ctx.props?.stamp, await hash(env.MCP_OWNER_KEY)))
        return fail('Authorization expired. Reconnect Brain OS.', 401);
      return serveMcp(request, env);
    }
  },
  defaultHandler: { fetch(request, env) {
    if (new URL(request.url).pathname === '/authorize') return authorize(request, env);
    return fail('Not found', 404);
  }},
  authorizeEndpoint: '/authorize',
  tokenEndpoint: '/oauth/token',
  clientRegistrationEndpoint: '/oauth/register',
  resourceMetadata: { resource: RESOURCE, authorization_servers:[ORIGIN] },
  scopesSupported:[SCOPE,'offline_access'], requiredScopes:[SCOPE],
  accessTokenTTL:3600, refreshTokenTTL:604800,
  clientIdMetadataDocumentEnabled:true
});

export default { async fetch(request, env, ctx) {
  const path = new URL(request.url).pathname;
  if (path === '/mcp' || path.startsWith('/mcp/') || path === '/authorize' ||
      path.startsWith('/oauth/') || path.startsWith('/.well-known/')) {
    if (!configured(env)) return fail('MCP setup incomplete; REST gateway is unaffected.',503);
    if (new URL(request.url).origin !== ORIGIN) return fail('Unexpected authorization host',403);
    return oauth.fetch(request, env, ctx);
  }
  return handleRequest(request, env);
}};
