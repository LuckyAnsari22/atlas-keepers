'use strict';
// Product clients as the signed-in user (permission-respecting). Paths are built only from
// validated ids, so assumeTrustedRoute is safe here.
function createClients(api) {
  const { assumeTrustedRoute } = api;
  const call = (fn) => async (method, path, body) => {
    const res = await fn(assumeTrustedRoute(path), {
      method,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`${method} ${path.split('?')[0]} -> ${res.status}`);
    return res.status === 204 ? null : res.json();
  };
  const conf = call((r, o) => api.asUser().requestConfluence(r, o));
  const jira = call((r, o) => api.asUser().requestJira(r, o));
  return {
    cf: { get: (p) => conf('GET', p), post: (p, b) => conf('POST', p, b), put: (p, b) => conf('PUT', p, b) },
    jira: { get: (p) => jira('GET', p), post: (p, b) => jira('POST', p, b) },
  };
}
const ID_RE = /^\d+$/;
function assertPageId(id) {
  if (!ID_RE.test(String(id))) throw new Error('Invalid page id');
  return String(id);
}
module.exports = { createClients, assertPageId };
