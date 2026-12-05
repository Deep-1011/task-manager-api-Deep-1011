const app = require('./app');
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Virtual events API listening on ${port}`));
