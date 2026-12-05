const app = require('./app');
const { port } = require('./config');
app.listen(port, () => console.log(`FinEdge API running on http://localhost:${port}`));
