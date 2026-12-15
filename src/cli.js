import { capture } from './capture.js';
import { files, format } from '../web/formats.js';

const [input, type = 'design', ...extra] = process.argv.slice(2);
if (input === '--help') {
  console.log('Usage: node src/cli.js <url> [design|skill|css|json]');
} else if (!input || !Object.hasOwn(files, type) || extra.length) {
  console.error('Usage: node src/cli.js <url> [design|skill|css|json]');
  process.exitCode = 1;
} else {
  try {
    process.stdout.write(format(await capture(input), type));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
