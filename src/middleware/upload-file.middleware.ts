import type { RequestHandler } from 'express';
import { resolve } from 'node:path';
import multer from 'multer';
import mimeTypes from 'mime-types';
import { nanoid } from 'nanoid';
import { StatusCodes } from 'http-status-codes';
import { HttpError } from '../exception/http-error.js';
import type { MiddlewareInterface } from '../types/middleware.interface.js';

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
        if (!file.mimetype.startsWith('image/')) {
          callback(new HttpError(StatusCodes.BAD_REQUEST, 'Avatar must be an image'));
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
        next(error);
      });
    };
  }
}
