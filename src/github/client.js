import { recentLocalDays } from './timezone.js';

export class GitHubApiError extends Error {
  constructor(message, { status = null, retryAfterMs = null, cause } = {}) {
    super(message, { cause });
    this.name = 'GitHubApiError';
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

const API_URL = 'https://api.github.com/graphql';

const DAY_FIELDS = `
  contributionCalendar { totalContributions }
  totalCommitContributions
  totalPullRequestContributions
  totalIssueContributions
  totalPullRequestReviewContributions
  restrictedContributionsCount
`;

/**
 * One GraphQL request with one aliased contributionsCollection per local day.
 * Returns days oldest -> today with raw GitHub numbers.
 */
export async function fetchActivity(config, { now = new Date(), fetchImpl = globalThis.fetch, retries = 3, retryBaseMs = 800 } = {}) {
  if (!config.githubToken) throw new GitHubApiError('GITHUB_TOKEN no está configurado.');
  if (!config.username) throw new GitHubApiError('GITHUB_USERNAME no está configurado.');

  const ranges = recentLocalDays(now, config.timezone, 7);
  const variables = { login: config.username };
  const aliases = ranges.map((range, i) => {
    const from = range.from.toISOString();
    // Guarantee from < to even when invoked exactly at local midnight.
    const toMs = Math.max(range.to.getTime(), range.from.getTime() + 1000);
    variables[`from${i}`] = from;
    variables[`to${i}`] = new Date(toMs).toISOString();
    return `day${i}: contributionsCollection(from: $from${i}, to: $to${i}) { ${DAY_FIELDS} }`;
  });
  const query = `query Activity(${['$login: String!', ...ranges.map((_, i) => `$from${i}: DateTime!, $to${i}: DateTime!`)].join(', ')}) {
    user(login: $login) {
      ${aliases.join('\n      ')}
    }
  }`;

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    let response;
    try {
      response = await fetchWithTimeout(fetchImpl, API_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.githubToken}`,
          'Content-Type': 'application/json',
          'User-Agent': 'graphic-coding-js-cozy-room',
        },
        body: JSON.stringify({ query, variables }),
      }, 15_000);
    } catch (error) {
      lastError = new GitHubApiError(`No se pudo contactar la API de GitHub: ${error.message}`, { cause: error });
      if (attempt < retries) {
        await sleep(retryBaseMs * 2 ** attempt);
        continue;
      }
      throw lastError;
    }

    const rateRemaining = response.headers.get('x-ratelimit-remaining');
    const body = await safeJson(response);
    const graphqlErrors = body?.errors?.map((e) => e.message).filter(Boolean).join('; ') ?? '';

    if (response.ok && body?.data?.user) {
      return ranges.map((range, i) => {
        const collection = body.data.user[`day${i}`];
        if (!collection) {
          throw new GitHubApiError(`La respuesta de GitHub no incluyó el día ${range.date}.`);
        }
        return {
          date: range.date,
          isToday: range.isToday,
          totalContributions: number(collection.contributionCalendar?.totalContributions),
          commits: number(collection.totalCommitContributions),
          prs: number(collection.totalPullRequestContributions),
          issues: number(collection.totalIssueContributions),
          reviews: number(collection.totalPullRequestReviewContributions),
          restricted: number(collection.restrictedContributionsCount),
        };
      });
    }

    if (response.ok && body && body.data !== undefined && !body.data?.user && !graphqlErrors) {
      throw new GitHubApiError(`El usuario de GitHub "${config.username}" no existe o no es accesible.`, { status: 404 });
    }

    const message = graphqlErrors || body?.message || `HTTP ${response.status}`;
    const rateLimited = response.status === 429 || (response.status === 403 && (rateRemaining === '0' || /rate limit/i.test(message)));
    const retryAfterMs = parseRetryAfter(response.headers.get('retry-after'));
    const resetMs = parseReset(response.headers.get('x-ratelimit-reset'));
    const waitMs = retryAfterMs ?? (rateLimited && resetMs ? Math.max(0, resetMs - Date.now()) : null);

    const summary = graphqlErrors ? `GitHub GraphQL: ${graphqlErrors}` : `GitHub respondió ${response.status}: ${message}`;
    lastError = new GitHubApiError(summary, { status: response.status, retryAfterMs: waitMs });

    const retryable = response.status === 429 || response.status >= 500 || rateLimited;
    if (!retryable || attempt === retries) throw lastError;

    // Never sleep absurdly long in a scheduled job; fail cleanly and keep the old GIF.
    const delay = waitMs ?? retryBaseMs * 2 ** attempt;
    if (delay > 30_000) {
      lastError.retryAfterMs = delay;
      throw lastError;
    }
    await sleep(delay);
  }
  throw lastError;
}

function number(value) {
  const n = Number(value ?? 0);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function parseRetryAfter(header) {
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(header);
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : null;
}

function parseReset(header) {
  if (!header) return null;
  const seconds = Number(header);
  return Number.isFinite(seconds) ? seconds * 1000 : null;
}

async function safeJson(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function fetchWithTimeout(fetchImpl, url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(`Timeout de ${timeoutMs} ms`)), timeoutMs);
  try {
    return await fetchImpl(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
