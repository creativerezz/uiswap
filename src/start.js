import { createApp } from './server.js';

const app = createApp();
const port = Number(process.env.PORT || 4317);
const url = 'http://127.0.0.1:' + port;

async function isUISwap() {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2000) });
    return (await response.text()).includes('<title>UISwap');
  } catch {
    return false;
  }
}

app.on('error', async (err) => {
  if (err.code !== 'EADDRINUSE') throw err;
  if (await isUISwap()) {
    console.log('UISwap is already running at ' + url);
    console.log('To restart it, stop the other copy first (Ctrl+C in its terminal).');
    return;
  }
  console.error('Port ' + port + ' is in use by another program.');
  console.error('Choose a different port, for example: PORT=' + (port + 1) + ' npm start');
  process.exitCode = 1;
});

app.listen(port, '127.0.0.1', () => {
  console.log('UISwap running at http://127.0.0.1:' + app.address().port);
});
