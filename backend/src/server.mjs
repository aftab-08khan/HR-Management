import { config } from './config.js';
import { createApp } from './app.js';

const app = await createApp();

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    void app.close().finally(() => process.exit(0));
  });
}

try {
  await app.listen({ host: config.host, port: config.port });
  app.log.info(`PeopleOS API listening on ${config.host}:${config.port}`);
} catch (error) {
  app.log.error(error, 'Failed to start PeopleOS backend');
  process.exitCode = 1;
  await app.close();
}
