const express = require('express');
const authenticate = require('../middleware/auth');
const news = require('../services/news');
const { HttpError } = require('../middleware/errors');

const router = express.Router();
router.use(authenticate);

// News based on the user's preferences
router.get('/', async (req, res, next) => {
  try {
    const articles = await news.forPreferences(req.user.preferences);
    const body = { news: articles };
    if (!news.isConfigured()) body.message = 'NEWS_API_KEY is not set, so no articles were fetched';
    res.json(body);
  } catch (e) { next(e); }
});

// Keyword search
router.get('/search/:keyword', async (req, res, next) => {
  try {
    res.json({ news: await news.search(req.params.keyword) });
  } catch (e) { next(e); }
});

// Read and favorite articles
function markHandler(listName) {
  return (req, res, next) => {
    const article = news.getArticle(req.params.id);
    if (!article) return next(new HttpError(404, 'Article not found. Fetch it via /news first.'));
    req.user[listName].set(article.id, article);
    res.json({ message: `Article added to ${listName}`, article });
  };
}
router.post('/:id/read', markHandler('read'));
router.post('/:id/favorite', markHandler('favorites'));
router.get('/read', (req, res) => res.json({ news: [...req.user.read.values()] }));
router.get('/favorites', (req, res) => res.json({ news: [...req.user.favorites.values()] }));

module.exports = router;
