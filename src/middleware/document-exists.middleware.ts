import asyncHandler from 'express-async-handler';
import type { Request, RequestHandler } from 'express';
import { StatusCodes } from 'http-status-codes';
import { HttpError } from '../exception/http-error.js';
import type { FindByIdServiceInterface } from '../types/find-by-id-service.interface.js';
import type { MiddlewareInterface } from '../types/middleware.interface.js';

export class DocumentExistsMiddleware<TDocument> implements MiddlewareInterface {
  public readonly execute: RequestHandler;

  constructor(
    service: FindByIdServiceInterface<TDocument>,
    getId: (req: Request) => string | undefined,
    private readonly resourceName: string,
    private readonly localName: string,
  ) {
    this.execute = asyncHandler(async (req, res, next) => {
      const id = getId(req);
      if (!id) {
        throw new HttpError(StatusCodes.NOT_FOUND, `${this.resourceName} not found`);
      }

      const document = await service.findById(id);
      if (!document) {
        throw new HttpError(StatusCodes.NOT_FOUND, `${this.resourceName} not found`);
      }

      res.locals[this.localName] = document;
      next();
    });
  }
}
