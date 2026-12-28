import 'reflect-metadata';
import { Application } from './application.js';
import { container } from './container.js';
import { TYPES } from './const/tokens.js';
import { ConfigService } from './config/config.service.js';
import { DatabaseService } from './service/database.service.js';

try {
  const config = container.get<ConfigService>(TYPES.Config);
  const application = container.get<Application>(TYPES.Application);
  await container.get<DatabaseService>(TYPES.Database).connect(config.get('databaseUrl'));
  application.init();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
