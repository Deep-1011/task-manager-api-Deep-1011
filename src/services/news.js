const crypto = require('crypto');
const { newsApiKey, cacheTtlMs } = require('../config');
const TtlCache = require('./cache');

const cache = new TtlCache(cacheTtlMs);
const articleIndex = new Map(); // id -> article, so users can mark read/favorite by id

const articleId = (url) => crypto.createHash('sha1').update(url).digest('hex').slice(0, 16);

function normalize(a) {
  const article = {
    id: articleId(a.url),
    title: a.title,
    description: a.description,
    url: a.url,
    source: a.source && a.source.name,
    author: a.author,
    image: a.urlToImage,
    publishedAt: a.publishedAt,
  };
  articleIndex.set(article.id, article);
  return article;
}

async function callNewsApi(query) {
  if (!newsApiKey) return [];
  const url = new URL('https://newsapi.org/v2/everything');
  url.searchParams.set('q', query);
  url.searchParams.set('language', 'en');
  url.searchParams.set('sortBy', 'publishedAt');
  url.searchParams.set('pageSize', '20');
  const res = await fetch(url, { headers: { 'X-Api-Key': newsApiKey } });
  if (!res.ok) {
    const body = await res.text();
    const err = new Error(`News provider error (${res.status}): ${body.slice(0, 200)}`);
    err.status = 502;
    throw err;
  }
  const data = await res.json();
  return (data.articles || []).filter((a) => a.url && a.title !== '[Removed]').map(normalize);
}

// Fetch (with cache) news for a query string.
async function search(query) {
  const key = query.toLowerCase().trim();
  const cached = cache.get(key);
  if (cached) return cached;
  const articles = await callNewsApi(key);
  cache.set(key, articles);
  return articles;
}

// News for a list of preferences: one query OR-ing all topics.
async function forPreferences(preferences) {
  if (!preferences.length) return search('top news');
  return search(preferences.map((p) => `"${p}"`).join(' OR '));
}

// Refresh cached queries in the background (call periodically).
async function refreshCache() {
  for (const key of cache.keys()) {
    try { cache.set(key, await callNewsApi(key)); } catch (e) { console.error('cache refresh failed', e.message); }
  }
}

const getArticle = (id) => articleIndex.get(id);

module.exports = { search, forPreferences, refreshCache, getArticle, isConfigured: () => Boolean(newsApiKey) };
