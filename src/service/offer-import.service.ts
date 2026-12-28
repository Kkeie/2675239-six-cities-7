import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { OfferInputDto } from '../dto/offer.dto.js';
import { RegisterUserDto } from '../dto/user.dto.js';
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { injectable } from 'inversify';
import { TYPES } from '../const/tokens.js';
import type { City } from '../types/offer.js';
import { DatabaseService } from './database.service.js';
import { LoggerService } from './logger.service.js';
import { CITY_LOCATIONS, OfferService } from './offer.service.js';
import { UserService } from './user.service.js';
import { inject } from 'inversify';

@injectable()
export class OfferImportService {
  constructor(
    @inject(TYPES.Database) private readonly database: DatabaseService,
    @inject(TYPES.UserService) private readonly userService: UserService,
    @inject(TYPES.OfferService) private readonly offerService: OfferService,
    @inject(TYPES.Logger) private readonly logger: LoggerService,
  ) {}

  public async import(filePath: string, databaseUrl: string): Promise<number> {
    await this.database.connect(databaseUrl);
    const input = createReadStream(filePath, { encoding: 'utf8' });
    const lines = createInterface({ input, crlfDelay: Infinity });
    let count = 0;

    try {
      for await (const rawLine of lines) {
        if (!rawLine) {
          continue;
        }
        const line = count === 0 ? rawLine.replace(/^\uFEFF/, '') : rawLine;
        const columns = line.split('\t');
        if (columns.length !== 17) {
          throw new Error(`Invalid TSV row ${count + 1}: expected 17 columns, received ${columns.length}.`);
        }

        const [title, description, publicationDate, city, previewImage, images, isPremium, type,
          rooms, guests, price, goods, name, email, avatarUrl, password, userType] = columns;

        const author = plainToInstance(RegisterUserDto, { name, email, password, type: userType });
        const offer = plainToInstance(OfferInputDto, {
          title,
          description,
          publicationDate,
          city,
          location: CITY_LOCATIONS[city as City],
          previewImage,
          images: images.split(','),
          isPremium: isPremium === 'true',
          type,
          rooms: Number(rooms),
          guests: Number(guests),
          price: Number(price),
          goods: goods.split(','),
        });
        const errors = [...await validate(author), ...await validate(offer)];
        if (!['true', 'false'].includes(isPremium) || errors.length) {
          const fields = errors.map((error) => error.property).join(', ') || 'isPremium';
          throw new Error(`Invalid TSV row ${count + 1}: ${fields}`);
        }

        const existingUser = await this.userService.findByEmail(email);
        const user = existingUser ?? await this.userService.create({ ...author, avatarUrl: avatarUrl || undefined });
        await this.offerService.create({
          ...offer,
          publicationDate: new Date(publicationDate),
          author: user.id,
        });
        count += 1;
      }
      this.logger.info('Offers imported to MongoDB', { count });
      return count;
    } finally {
      lines.close();
      input.destroy();
      await this.database.disconnect();
    }
  }
}
