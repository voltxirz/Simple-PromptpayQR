const http = require('http');
const app = require('./app');
const PORT = process.env.PORT || 8080;
http.createServer(app).listen(PORT, () => {
  console.log(`One-Pay running on http://localhost:${PORT}`);
});
