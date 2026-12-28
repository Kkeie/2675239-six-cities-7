import type { RequestHandler } from 'express';
import type { MiddlewareInterface } from './middleware.interface.js';

export type RouteMethod = 'get' | 'post' | 'patch' | 'delete';

export interface RouteInterface {
  method: RouteMethod;
  path: string;
  handler: RequestHandler;
  middlewares?: MiddlewareInterface[];
}
