// Starts the Sutradhar Stationery shop. Run it with:  node server.js
// The port number comes from the PORT setting (default 3000).
import { loadConfig } from './src/config.js';
import { createApp } from './src/app.js';

const config = loadConfig();
const server = createApp(config);

server.listen(config.port, () => {
  console.log(`Sutradhar Stationery is running at http://localhost:${config.port}`);
  console.log(`Owner page: http://localhost:${config.port}/#/owner`);
  if (config.passwordWasGenerated) {
    console.log('No OWNER_PASSWORD was set, so a temporary owner password was made for this run:');
    console.log(`  ${config.ownerPassword}`);
    console.log('To keep your own password, copy .env.example to .env and set OWNER_PASSWORD.');
  }
});
