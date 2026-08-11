import { app } from './app.js';
import { config } from './config.js';

app.listen(config.port, () => {
  console.log(`ERP Backend Server running on http://localhost:${config.port}`);
});
