'use strict';
// Defensive Teamwork Graph client. The API returns HTTP 200 for many failures
// (bad operation name, missing scope, rate limit), so success = data present AND no errors.
// Calls only work asUser(); results are permission-filtered for the current user.
const OP_RE = /^[A-Za-z0-9]{3,}_[A-Za-z0-9]{4,}$/;

function assertOperationName(name) {
  if (!OP_RE.test(name) || name.length > 100) {
    throw new Error(`Invalid Teamwork Graph operation name "${name}" (need company_operation, 3+/4+ chars)`);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function twgQuery(client, { query, variables, operationName }, { retries = 3, wait = sleep } = {}) {
  assertOperationName(operationName);
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await client.requestTeamworkGraph(query, variables, operationName);
    const json = await res.json();
    const errs = (json && json.errors) || [];
    if (json && json.data && errs.length === 0) return json.data;
    lastErr = new Error(`TWG query failed: ${JSON.stringify(errs).slice(0, 300)}`);
    const msg = JSON.stringify(errs);
    if (/RATE_LIMIT|QUERY_NOT_FOUND/.test(msg) && attempt < retries) { await wait(500 * 2 ** attempt); continue; }
    break;
  }
  throw lastErr;
}

// Curated queries return <=25 rows per page; a short page can still have hasNextPage.
async function twgPaged(client, build, opts) {
  const rows = [];
  let after = null;
  for (let i = 0; i < 40; i++) {
    const data = await twgQuery(client, build(after), opts);
    const conn = data.customQuery || Object.values(data)[0];
    rows.push(...((conn && conn.edges) || []).map((e) => e.node));
    if (!conn || !conn.pageInfo || !conn.pageInfo.hasNextPage) break;
    after = conn.pageInfo.endCursor;
  }
  return rows;
}

module.exports = { twgQuery, twgPaged, assertOperationName };
