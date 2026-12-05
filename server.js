const app = require('./app');
const news = require('./src/services/news');

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Server is listening on ${port}`));

// Keep cached news fresh in the background.
setInterval(() => news.refreshCache(), 10 * 60 * 1000).unref();
