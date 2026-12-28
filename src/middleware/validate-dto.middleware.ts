import asyncHandler from 'express-async-handler';
import type { RequestHandler } from 'express';
import { plainToInstance, type ClassConstructor } from 'class-transformer';
import { validate } from 'class-validator';
import { StatusCodes } from 'http-status-codes';
import { HttpError } from '../exception/http-error.js';
import type { MiddlewareInterface } from '../types/middleware.interface.js';

export class ValidateDtoMiddleware implements MiddlewareInterface {
  public readonly execute: RequestHandler;

  constructor(dtoClass: ClassConstructor<object>, private readonly source: 'body' | 'query' | 'params' = 'body', partial = false) {
    this.execute = asyncHandler(async (req, _res, next) => {
      let sourceData: unknown;
      switch (this.source) {
        case 'body':
          sourceData = req.body;
          break;
        case 'query':
          sourceData = req.query;
          break;
        case 'params':
          sourceData = req.params;
          break;
      }
      if (this.source === 'body'
        && (typeof sourceData !== 'object' || sourceData === null || Array.isArray(sourceData))) {
        throw new HttpError(StatusCodes.BAD_REQUEST, 'Request body must be an object');
      }

      const dto = plainToInstance(dtoClass, sourceData, { excludeExtraneousValues: true, exposeUnsetFields: false });
      if (partial && !Object.values(dto).some((value) => value !== undefined)) {
        throw new HttpError(StatusCodes.BAD_REQUEST, 'Provide at least one editable field');
      }
      const errors = await validate(dto, { skipUndefinedProperties: partial });
      if (errors.length > 0) {
        const messages = errors.flatMap((error) => Object.values(error.constraints ?? {}));
        throw new HttpError(StatusCodes.BAD_REQUEST, messages.join('; ') || 'Request body is invalid');
      }

      if (this.source === 'body') {
        req.body = dto;
      }
      next();
    });
  }
}
