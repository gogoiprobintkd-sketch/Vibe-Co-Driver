// Starts Godaam. Run it with:  node server.js
// Open the address it prints in your browser. Stop it with Ctrl+C.

const os = require('node:os');
const config = require('./src/config');
const { createApp } = require('./src/app');

function addressesOnThisWifi() {
  const addresses = [];
  for (const connections of Object.values(os.networkInterfaces())) {
    for (const connection of connections) {
      if (connection.family === 'IPv4' && !connection.internal) {
        addresses.push(connection.address);
      }
    }
  }
  return addresses;
}

const server = createApp();

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${config.PORT} is already in use.`);
    console.error('Close the other program, or choose another port with the PORT setting.');
  } else {
    console.error('The server could not start:', error.message);
  }
  process.exit(1);
});

server.listen(config.PORT, config.HOST, () => {
  const port = server.address().port;
  console.log(`Godaam is running. Open this on your computer: http://localhost:${port}`);
  if (config.HOST === '0.0.0.0') {
    for (const address of addressesOnThisWifi()) {
      console.log(`On a phone using the same Wi-Fi, open: http://${address}:${port}`);
    }
  }
});
