#!/usr/bin/env node
import 'reflect-metadata';
import axios from 'axios';
import { container } from './container.js';
import { TYPES } from './const/tokens.js';
import { createWriteStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import chalk from 'chalk';
import type { OfferSeed } from './types/offer.js';
import { OfferImportService } from './service/offer-import.service.js';
import { ConfigService } from './config/config.service.js';

const HELP_TEXT = `Программа для подготовки данных сервиса «Шесть городов».

Доступные команды
  --help                            Показать справку
  --version                         Показать версию приложения
  --import <filepath> [mongodb-url] Импортировать TSV-файл в MongoDB
  --generate <n> <filepath> <url>    Сгенерировать TSV-файл`;

const printHelp = (): void => console.log(chalk.cyan(HELP_TEXT));

const printVersion = async (): Promise<void> => {
  const packageJsonPath = new URL('../package.json', import.meta.url);
  const packageInfo = JSON.parse(await readFile(packageJsonPath, 'utf8')) as { version: string };
  console.log(chalk.green(packageInfo.version));
};

const randomItem = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

interface OfferPool {
  titles: string[];
  descriptions: string[];
  publicationDates: string[];
  cities: OfferSeed['city'][];
  previewImages: string[];
  images: string[][];
  premiums: boolean[];
  types: OfferSeed['type'][];
  rooms: number[];
  guests: number[];
  prices: number[];
  goods: string[][];
  authors: OfferSeed['author'][];
}

const createOfferPool = (offers: OfferSeed[]): OfferPool => ({
  titles: offers.map((offer) => offer.title),
  descriptions: offers.map((offer) => offer.description),
  publicationDates: offers.map((offer) => offer.publicationDate),
  cities: offers.map((offer) => offer.city),
  previewImages: offers.map((offer) => offer.previewImage),
  images: offers.map((offer) => offer.images),
  premiums: offers.map((offer) => offer.isPremium),
  types: offers.map((offer) => offer.type),
  rooms: offers.map((offer) => offer.rooms),
  guests: offers.map((offer) => offer.guests),
  prices: offers.map((offer) => offer.price),
  goods: offers.map((offer) => offer.goods),
  authors: offers.map((offer) => offer.author),
});

const createTsvOffer = (pool: OfferPool): string => {
  const author = randomItem(pool.authors);
  const fields: Array<string | number | boolean> = [
    randomItem(pool.titles),
    randomItem(pool.descriptions),
    randomItem(pool.publicationDates),
    randomItem(pool.cities),
    randomItem(pool.previewImages),
    randomItem(pool.images).join(','),
    randomItem(pool.premiums),
    randomItem(pool.types),
    randomItem(pool.rooms),
    randomItem(pool.guests),
    randomItem(pool.prices),
    randomItem(pool.goods).join(','),
    author.name,
    author.email,
    author.avatarUrl,
    author.password,
    author.type,
  ];
  return fields.map(String).join('\t');
};

async function* generateRows(count: number, pool: OfferPool): AsyncGenerator<string> {
  const chunkSize = 256;
  let rows: string[] = [];
  for (let index = 0; index < count; index += 1) {
    rows.push(`${createTsvOffer(pool)}\n`);
    if (rows.length === chunkSize) {
      yield rows.join('');
      rows = [];
    }
  }
  if (rows.length > 0) {
    yield rows.join('');
  }
}
const generateOffers = async (countValue: string, filePath: string, url: string): Promise<void> => {
  const count = Number(countValue);
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new Error('The number of offers must be a positive safe integer.');
  }
  if (!filePath || !url) {
    throw new Error('Usage: --generate <n> <filepath> <url>');
  }

  const { data } = await axios.get<OfferSeed[]>(url);
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('The JSON service must return a non-empty array of offer templates.');
  }

  await pipeline(
    Readable.from(generateRows(count, createOfferPool(data))),
    createWriteStream(resolve(filePath), { encoding: 'utf8' }),
  );
  console.log(chalk.green(`Generated ${count} offers in ${resolve(filePath)}`));
};

const run = async (args: string[]): Promise<void> => {
  const [command, ...parameters] = args;
  try {
    switch (command) {
      case undefined:
      case '--help':
        printHelp();
        break;
      case '--version':
        await printVersion();
        break;
      case '--import':
        if (!parameters[0]) {
          throw new Error('Usage: --import <filepath> [mongodb-url]');
        }
        {
          const config = container.get<ConfigService>(TYPES.Config);
          const importer = container.get<OfferImportService>(TYPES.OfferImportService);
          const count = await importer.import(resolve(parameters[0]), parameters[1] ?? config.get('databaseUrl'));
          console.log(chalk.green(`Imported offers: ${count}`));
        }
        break;
      case '--generate':
        await generateOffers(parameters[0], parameters[1], parameters[2]);
        break;
      default:
        console.error(chalk.red(`Unknown command: ${command}`));
        printHelp();
        process.exitCode = 1;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(chalk.red(message));
    process.exitCode = 1;
  }
};

await run(process.argv.slice(2));
