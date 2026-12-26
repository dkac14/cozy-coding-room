import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchActivity, GitHubApiError } from '../src/github/client.js';

const NOW = new Date('2026-03-15T15:00:00Z'); // 10:00 en Guayaquil
const CONFIG = { githubToken: 'tok_test', username: 'octocat', timezone: 'America/Guayaquil' };

function gqlBody(overrides = {}) {
  const user = {};
  for (let i = 0; i < 7; i += 1) {
    user[`day${i}`] = {
      contributionCalendar: { totalContributions: i },
      totalCommitContributions: i,
      totalPullRequestContributions: 0,
      totalIssueContributions: 0,
      totalPullRequestReviewContributions: 0,
      restrictedContributionsCount: 0,
      ...(overrides[i] ?? {}),
    };
  }
  return { data: { user } };
}

function jsonResponse(body, { status = 200, headers = {} } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(headers),
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  };
}

test('fetchActivity hace una sola petición GraphQL con un alias por día local', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return jsonResponse(gqlBody({ 6: { totalCommitContributions: 4, totalPullRequestContributions: 2, totalIssueContributions: 1, totalPullRequestReviewContributions: 3, restrictedContributionsCount: 2 } }));
  };

  const days = await fetchActivity(CONFIG, { now: NOW, fetchImpl });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.github.com/graphql');
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer tok_test');
  assert.ok(calls[0].options.signal instanceof AbortSignal);

  const payload = JSON.parse(calls[0].options.body);
  assert.equal(payload.variables.login, 'octocat');
  assert.match(payload.query, /day0: contributionsCollection/);
  assert.match(payload.query, /day6: contributionsCollection/);
  // 7 días locales completos, del más antiguo (9 mar) a hoy (15 mar) en UTC-5.
  assert.equal(payload.variables.from0, '2026-03-09T05:00:00.000Z');
  assert.equal(payload.variables.to0, '2026-03-10T05:00:00.000Z');
  assert.equal(payload.variables.from6, '2026-03-15T05:00:00.000Z');
  assert.equal(payload.variables.to6, NOW.toISOString());

  assert.equal(days.length, 7);
  assert.equal(days[0].date, '2026-03-09');
  assert.equal(days[6].date, '2026-03-15');
  assert.equal(days[6].isToday, true);
  assert.equal(days[5].isToday, false);
  assert.deepEqual(days[6], {
    date: '2026-03-15',
    isToday: true,
    totalContributions: 6,
    commits: 4,
    prs: 2,
    issues: 1,
    reviews: 3,
    restricted: 2,
  });
});

test('fetchActivity convierte valores ausentes o inválidos en 0', async () => {
  const fetchImpl = async () =>
    jsonResponse(
      gqlBody({
        0: { contributionCalendar: {}, totalCommitContributions: -3, totalPullRequestContributions: 'x', totalIssueContributions: null, totalPullRequestReviewContributions: NaN, restrictedContributionsCount: undefined },
      }),
    );
  const days = await fetchActivity(CONFIG, { now: NOW, fetchImpl });
  for (const key of ['totalContributions', 'commits', 'prs', 'issues', 'reviews', 'restricted']) {
    assert.equal(days[0][key], 0, key);
  }
});

test('fetchActivity reintenta errores 5xx y luego devuelve los días', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    if (calls === 1) return jsonResponse({ message: 'Server Error' }, { status: 500 });
    return jsonResponse(gqlBody());
  };
  const days = await fetchActivity(CONFIG, { now: NOW, fetchImpl, retries: 2, retryBaseMs: 1 });
  assert.equal(calls, 2);
  assert.equal(days.length, 7);
});

test('fetchActivity reintenta tras un 429 con Retry-After corto', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    if (calls === 1) return jsonResponse({ message: 'secondary rate limit' }, { status: 429, headers: { 'retry-after': '0' } });
    return jsonResponse(gqlBody());
  };
  const days = await fetchActivity(CONFIG, { now: NOW, fetchImpl, retries: 1, retryBaseMs: 1 });
  assert.equal(calls, 2);
  assert.equal(days.length, 7);
});

test('fetchActivity no reintenta credenciales inválidas (401)', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return jsonResponse({ message: 'Bad credentials' }, { status: 401 });
  };
  await assert.rejects(
    () => fetchActivity(CONFIG, { now: NOW, fetchImpl, retries: 3, retryBaseMs: 1 }),
    (error) => {
      assert.ok(error instanceof GitHubApiError);
      assert.equal(error.status, 401);
      assert.match(error.message, /Bad credentials/);
      return true;
    },
  );
  assert.equal(calls, 1);
});

test('fetchActivity falla rápido si el rate limit se reanuda demasiado tarde', async () => {
  let calls = 0;
  const reset = Math.floor(Date.now() / 1000) + 120;
  const fetchImpl = async () => {
    calls += 1;
    return jsonResponse(
      { message: 'API rate limit exceeded' },
      { status: 403, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(reset) } },
    );
  };
  const before = Date.now();
  await assert.rejects(
    () => fetchActivity(CONFIG, { now: NOW, fetchImpl, retries: 3, retryBaseMs: 1 }),
    (error) => {
      assert.ok(error instanceof GitHubApiError);
      assert.equal(error.status, 403);
      assert.ok(error.retryAfterMs >= 100_000 && error.retryAfterMs <= 130_000, `retryAfterMs=${error.retryAfterMs}`);
      return true;
    },
  );
  // No debe haber dormido los 2 minutos: falla de inmediato conservando el GIF anterior.
  assert.ok(Date.now() - before < 5000);
  assert.equal(calls, 1);
});

test('fetchActivity informa cuando el usuario no existe', async () => {
  const fetchImpl = async () => jsonResponse({ data: { user: null }, errors: [{ message: 'Could not resolve to a User with the login of octocat.' }] });
  await assert.rejects(
    () => fetchActivity(CONFIG, { now: NOW, fetchImpl, retries: 0 }),
    (error) => {
      assert.ok(error instanceof GitHubApiError);
      assert.match(error.message, /Could not resolve to a User/);
      return true;
    },
  );

  const fetchEmpty = async () => jsonResponse({ data: { user: null } });
  await assert.rejects(
    () => fetchActivity(CONFIG, { now: NOW, fetchImpl: fetchEmpty, retries: 0 }),
    (error) => {
      assert.ok(error instanceof GitHubApiError);
      assert.equal(error.status, 404);
      assert.match(error.message, /no existe o no es accesible/);
      return true;
    },
  );
});

test('fetchActivity falla si la respuesta no incluye algún día', async () => {
  const body = gqlBody();
  delete body.data.user.day4;
  const fetchImpl = async () => jsonResponse(body);
  await assert.rejects(() => fetchActivity(CONFIG, { now: NOW, fetchImpl, retries: 0 }), /no incluyó el día 2026-03-13/);
});

test('fetchActivity reintenta errores de red y termina lanzando GitHubApiError', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    throw new Error('ECONNRESET');
  };
  await assert.rejects(
    () => fetchActivity(CONFIG, { now: NOW, fetchImpl, retries: 1, retryBaseMs: 1 }),
    (error) => {
      assert.ok(error instanceof GitHubApiError);
      assert.match(error.message, /No se pudo contactar la API de GitHub: ECONNRESET/);
      assert.equal(error.cause?.message, 'ECONNRESET');
      return true;
    },
  );
  assert.equal(calls, 2);
});

test('fetchActivity tolera respuestas sin JSON y respuestas GraphQL parciales', async () => {
  const garbage = async () => jsonResponse('<html>Bad gateway</html>', { status: 200 });
  await assert.rejects(() => fetchActivity(CONFIG, { now: NOW, fetchImpl: garbage, retries: 0 }), GitHubApiError);

  // Con data.user presente y errores parciales, se usan los datos disponibles.
  const partial = async () => jsonResponse({ ...gqlBody(), errors: [{ message: 'partial warning' }] });
  const days = await fetchActivity(CONFIG, { now: NOW, fetchImpl: partial, retries: 0 });
  assert.equal(days.length, 7);
});

test('fetchActivity valida token y usuario antes de llamar a la red', async () => {
  let called = false;
  const fetchImpl = async () => {
    called = true;
    return jsonResponse(gqlBody());
  };
  await assert.rejects(() => fetchActivity({ ...CONFIG, githubToken: '' }, { now: NOW, fetchImpl }), /GITHUB_TOKEN no está configurado/);
  await assert.rejects(() => fetchActivity({ ...CONFIG, username: '' }, { now: NOW, fetchImpl }), /GITHUB_USERNAME no está configurado/);
  assert.equal(called, false);
});
