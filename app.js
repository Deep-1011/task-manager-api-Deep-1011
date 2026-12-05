require('dotenv').config();
const express = require('express');
const authRoutes = require('./src/routes/auth');
const eventRoutes = require('./src/routes/events');
const { errorHandler } = require('./src/middleware/errors');

const app = express();
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/', authRoutes);
app.use('/events', eventRoutes);
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use(errorHandler);

module.exports = app;
