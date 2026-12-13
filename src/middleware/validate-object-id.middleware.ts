import type { RequestHandler } from 'express';
import { StatusCodes } from 'http-status-codes';
import { injectable } from 'inversify';
import { HttpError } from '../exception/http-error.js';
import type { MiddlewareInterface } from '../types/middleware.interface.js';

@injectable()
export class ValidateObjectIdMiddleware implements MiddlewareInterface {
  public readonly execute: RequestHandler = (req, _res, next) => {
    const idParameter = Object.entries(req.params).find(([name]) => /id$/i.test(name));
    if (!idParameter) {
      next();
      return;
    }

    const [name, id] = idParameter;
    if (!/^[\da-f]{24}$/i.test(id)) {
      next(new HttpError(StatusCodes.BAD_REQUEST, `Invalid ${name}`));
      return;
    }

    next();
  };
}
