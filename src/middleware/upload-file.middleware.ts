import { open, unlink } from 'node:fs/promises';
import type { RequestHandler } from 'express';
import { resolve } from 'node:path';
import multer from 'multer';
import mimeTypes from 'mime-types';
import { nanoid } from 'nanoid';
import { StatusCodes } from 'http-status-codes';
import { HttpError } from '../exception/http-error.js';
import type { MiddlewareInterface } from '../types/middleware.interface.js';

const signatures = new Map([
  ['image/jpeg', Buffer.from('ffd8ff', 'hex')],
  ['image/png', Buffer.from('89504e470d0a1a0a', 'hex')],
]);

const validateImage = async (file: Express.Multer.File): Promise<void> => {
  const signature = signatures.get(file.mimetype);
  const handle = await open(file.path, 'r');
  const header = Buffer.alloc(8);
  try {
    await handle.read(header, 0, header.length, 0);
  } finally {
    await handle.close();
  }
  if (!signature || !header.subarray(0, signature.length).equals(signature)) {
    await unlink(file.path);
    throw new HttpError(StatusCodes.BAD_REQUEST, 'Invalid image content');
  }
};

export class UploadFileMiddleware implements MiddlewareInterface {
  public readonly execute: RequestHandler;

  constructor(uploadDirectory: string, fieldName: string) {
    const storage = multer.diskStorage({
      destination: resolve(uploadDirectory),
      filename: (_req, file, callback) => {
        const extension = mimeTypes.extension(file.mimetype);
        if (!extension) {
          callback(new HttpError(StatusCodes.BAD_REQUEST, 'Unsupported file type'), '');
          return;
        }
        callback(null, `${nanoid()}.${extension}`);
      },
    });
    const upload = multer({
      storage,
      fileFilter: (_req, file, callback) => {
        if (!signatures.has(file.mimetype)) {
          callback(new HttpError(StatusCodes.BAD_REQUEST, 'Avatar must be JPEG or PNG'));
          return;
        }
        callback(null, true);
      },
    }).single(fieldName);

    this.execute = (req, res, next) => {
      upload(req, res, (error) => {
        if (error instanceof multer.MulterError) {
          next(new HttpError(StatusCodes.BAD_REQUEST, error.message));
          return;
        }
        if (error || !req.file) {
          next(error);
          return;
        }
        validateImage(req.file).then(() => next()).catch(next);
      });
    };
  }
}
