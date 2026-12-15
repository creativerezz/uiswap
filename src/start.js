import { createApp } from './server.js';

const app = createApp();
app.listen(Number(process.env.PORT || 4317), '127.0.0.1', () => {
  console.log('UISwap running at http://127.0.0.1:' + app.address().port);
});
