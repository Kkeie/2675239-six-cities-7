import type { RequestHandler } from 'express';

export interface MiddlewareInterface {
  execute: RequestHandler;
}
