import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { mockGitHub } from './mock-github.mjs';
import { ORIGIN, RESOURCE, SCOPE } from '../src/mcp.mjs';

const KEY = 'local-test-only-' + 'a'.repeat(40);
const CALLBACK = 'https://chatgpt.com/connector_platform_oauth_redirect';
const formHeaders = {'content-type':'application/x-www-form-urlencoded'};
const rpcHeaders = {'content-type':'application/json','accept':'application/json, text/event-stream'};

test('MCP Worker: OAuth discovery, PKCE, consent, tool dispatch, REST isolation', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'brain-mcp-'));
  const bundle = join(dir, 'worker.mjs');
  let mf;
  const mock = mockGitHub();
  t.after(async () => { await mf?.dispose(); await rm(dir,{recursive:true,force:true}); });
  await build({entryPoints:[fileURLToPath(new URL('../src/worker.mjs',import.meta.url))],
    outfile:bundle,bundle:true,format:'esm',platform:'browser',conditions:['workerd','worker','import'],
    external:['node:*','cloudflare:*']});
  mf = new Miniflare(convertV4MiniflareOptions({modules:true,rootPath:dir,scriptPath:bundle,compatibilityDate:'2026-01-01',
    compatibilityFlags:['nodejs_compat','global_fetch_strictly_public'],
    kvNamespaces:['OAUTH_KV'],outboundService:async req => {
      if (new URL(req.url).hostname !== 'api.github.com') return new Response('No network in tests',{status:403});
      return mock.fetch(req.url,{method:req.method,body:await req.text()});
    },bindings:{MCP_OWNER_KEY:KEY,GATEWAY_API_KEY:'rest-test-key',GITHUB_TOKEN:'mock-not-live',BRAIN_ALLOWED_REPOS:'kntdec02/demo'}}));
  const call = (path,init={}) => mf.dispatchFetch(ORIGIN+path,{redirect:'manual',...init});
  const post = (path,data,headers={}) => call(path,{method:'POST',headers:{...formHeaders,...headers},body:new URLSearchParams(data).toString()});
  const check = async (res,status) => {assert.equal(res.status,status,await res.clone().text());return res;};
  const rpc = (method,params,token,headers={}) => call('/mcp',{method:'POST',headers:{...rpcHeaders,
    ...(token?{authorization:'Bearer '+token}:{}), ...headers},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
  await check(await call('/health'),200);
  await check(await call('/boot'),401);
  const denied = await check(await rpc('tools/list',{},undefined),401);
  assert.match(denied.headers.get('www-authenticate'), /resource_metadata/);
  await check(await rpc('tools/list',{},'rest-test-key'),401);
  const metadata = await (await check(await call('/.well-known/oauth-protected-resource/mcp'),200)).json();
  assert.equal(metadata.resource,RESOURCE);
  const discovery = await (await check(await call('/.well-known/oauth-authorization-server'),200)).json();
  assert.equal(discovery.authorization_endpoint,ORIGIN+'/authorize');
  assert.ok(discovery.code_challenge_methods_supported.includes('S256'));
  const registration = await call('/oauth/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
    client_name:'Local Brain test',redirect_uris:[CALLBACK],grant_types:['authorization_code','refresh_token'],
    response_types:['code'],token_endpoint_auth_method:'none'})});
  assert.ok([200,201].includes(registration.status),await registration.clone().text());
  const client = await registration.json();
  const verifier = randomBytes(32).toString('base64url');
  const authorize = new URLSearchParams({client_id:client.client_id,redirect_uri:CALLBACK,response_type:'code',
    state:'local-test-state',scope:SCOPE,resource:RESOURCE,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'});
  const invalid = new URLSearchParams(authorize);invalid.set('redirect_uri','https://example.org/steal');
  await check(await call('/authorize?'+invalid),403);
  const getForm = async () => {
    const page = await check(await call('/authorize?'+authorize),200);
    // Native HTML POSTs with no-referrer send Origin: null (Fetch Standard).
    // The consent document must preserve its own origin without exposing its query.
    assert.equal(page.headers.get('referrer-policy'),'strict-origin');
    assert.match(page.headers.get('content-security-policy'), /form-action 'self'/);
    const handle = (await page.text()).match(/name="handle" value="([^"]+)"/)?.[1];
    const cookie = page.headers.get('set-cookie')?.split(';')[0];
    assert.ok(handle && cookie,'Missing consent handle or CSRF cookie');
    return {handle,cookie};
  };
  const approve = (f,key=KEY,withCookie=true) => post('/authorize',{handle:f.handle,decision:'approve',owner_key:key},
    {origin:ORIGIN,...(withCookie?{cookie:f.cookie}:{})});
  await check(await approve(await getForm(),'wrong'),401);
  await check(await approve(await getForm(),KEY,false),400);
  // Correct key and consent cookie must NOT authorize cross-origin or opaque origins.
  const originForm = await getForm();
  const submit = origin => post('/authorize',{handle:originForm.handle,decision:'approve',owner_key:KEY},
    {cookie:originForm.cookie,...(origin === undefined ? {} : {origin})});
  for (const origin of ['https://chatgpt.com','https://example.org','null',undefined]) {
    const rejected = await check(await submit(origin),403);
    assert.equal(await rejected.text(),'Forbidden origin');
  }
  const accepted = await check(await submit(ORIGIN),302);
  assert.equal(accepted.headers.get('referrer-policy'),'no-referrer');
  const noPkce = new URLSearchParams(authorize);noPkce.delete('code_challenge');noPkce.delete('code_challenge_method');
  await check(await call('/authorize?'+noPkce),400);
  const f = await getForm();
  const granted = await check(await approve(f),302);
  const redirect = new URL(granted.headers.get('location'));
  assert.equal(redirect.origin+redirect.pathname,CALLBACK);
  assert.equal(redirect.searchParams.get('state'),'local-test-state');
  const code = redirect.searchParams.get('code');assert.ok(code);
  await check(await approve(f),400);
  const tokenBody={grant_type:'authorization_code',client_id:client.client_id,redirect_uri:CALLBACK,code,code_verifier:verifier,resource:RESOURCE};
  const tokens = await (await check(await post('/oauth/token',tokenBody),200)).json();
  assert.ok(tokens.access_token && tokens.refresh_token);
  await check(await call('/boot',{headers:{authorization:'Bearer '+tokens.access_token}}),401);
  const initialized=await (await check(await rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'local-test',version:'1'}},tokens.access_token),200)).json();
  assert.equal(initialized.result.serverInfo.name,'anyonecanbeahero-brain');
  const tools=await (await check(await rpc('tools/list',{},tokens.access_token),200)).json();
  assert.deepEqual(tools.result.tools.map(x=>x.name).sort(),['bootBrain','getProjectCache','listBrainTree','logDiary','readNote','upsertKnowledge','upsertProjectCache']);
  const blocked=await (await check(await rpc('tools/call',{name:'getProjectCache',arguments:{project:'other/no'}},tokens.access_token),200)).json();
  assert.equal(blocked.result.isError,true);
  assert.match(blocked.result.content[0].text,/allowlist|allowed/i);
  await check(await rpc('tools/list',{},tokens.access_token,{origin:'https://example.org'}),403);
  const invoke = async (name,args) => (await (await check(await rpc('tools/call',{name,arguments:args},tokens.access_token),200)).json()).result;
  const boot = await invoke('bootBrain',{});
  assert.equal(boot.structuredContent?.boot,'# BOOT',JSON.stringify(boot));
  const write = await invoke('upsertKnowledge',{path:'knowledge/local-only.md',content:'# Mock note',expected_sha:null});
  assert.equal(write.structuredContent?.ok,true,JSON.stringify(write));
  const read = await invoke('readNote',{path:'knowledge/local-only.md'});
  assert.equal(read.structuredContent?.content,'# Mock note');
  const entry = {project:'kntdec02/demo',date:'2026-12-18',slug:'mock-only',title:'Mock entry',outcome:'OK',goal:'Test',what_happened:'Mock write'};
  assert.equal((await invoke('logDiary',entry)).structuredContent?.ok,true);
  assert.equal((await invoke('logDiary',entry)).structuredContent?.duplicate,true);
  assert.ok(mock.files('kntdec02/demo')['.ai-cache/diary/index.json']);
  assert.equal(mock.files('kntdec02/anyonecanbeahero')['.ai-cache/diary/index.json'],undefined);
  const refresh = await (await check(await post('/oauth/token',{grant_type:'refresh_token',client_id:client.client_id,refresh_token:tokens.refresh_token,resource:RESOURCE}),200)).json();
  assert.ok(refresh.access_token);
  await check(await rpc('tools/list',{},refresh.access_token),200);
});
