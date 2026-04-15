// Wait for the Vite dev server to be ready before launching Electron.
const http = require('http');

const URL = 'http://localhost:5173';
const MAX_RETRIES = 60;
const INTERVAL_MS = 500;

let retries = 0;

function check() {
  http.get(URL, (res) => {
    if (res.statusCode >= 200 && res.statusCode < 400) {
      process.exit(0);
    } else {
      retry();
    }
  }).on('error', retry);
}

function retry() {
  if (++retries > MAX_RETRIES) {
    console.error('Timed out waiting for Vite dev server at ' + URL);
    process.exit(1);
  }
  setTimeout(check, INTERVAL_MS);
}

check();
