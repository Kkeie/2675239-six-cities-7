import convict from 'convict';
import convictFormats from 'convict-format-with-validator';
import dotenv from 'dotenv';
import { injectable } from 'inversify';

convict.addFormats(convictFormats);
convict.addFormat({
  name: 'non-empty-string',
  validate: (value: unknown) => {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error('must be a non-empty string');
    }
  },
});

export interface AppConfig {
  port: number;
  databaseUrl: string;
  uploadDirectory: string;
}

const configSchema: convict.Schema<AppConfig> = {
  port: {
    doc: 'Port where the application accepts connections',
    format: 'port',
    default: null,
    env: 'PORT',
  },
  databaseUrl: {
    doc: 'MongoDB connection URL',
    format: 'non-empty-string',
    default: null,
    env: 'MONGO_URL',
    sensitive: true,
  },
  uploadDirectory: {
    doc: 'Directory used to store uploaded user files',
    format: 'non-empty-string',
    default: null,
    env: 'UPLOAD_DIRECTORY',
  },
};

@injectable()
export class ConfigService {
  private readonly config: convict.Config<AppConfig>;

  constructor() {
    dotenv.config({ quiet: true });
    this.config = convict<AppConfig>(configSchema);
    this.config.validate({ allowed: 'strict' });
  }

  public get<K extends keyof AppConfig>(key: K): AppConfig[K] {
    return this.config.get(key) as AppConfig[K];
  }
}
