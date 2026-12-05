require('dotenv').config();
const express = require('express');
const userRoutes = require('./src/routes/users');
const newsRoutes = require('./src/routes/news');
const { notFound, errorHandler } = require('./src/middleware/errors');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/users', userRoutes);
app.use('/news', newsRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
