import cors from 'cors';
import { inject, injectable } from 'inversify';
import express, { type Express } from 'express';
import { resolve } from 'node:path';
import { TYPES } from './const/tokens.js';
import { ConfigService } from './config/config.service.js';
import { OffersController } from './controller/offers.controller.js';
import { UsersController } from './controller/users.controller.js';
import { CommentsController } from './controller/comments.controller.js';
import { ExceptionFilter } from './exception/exception.filter.js';
import { LoggerService } from './service/logger.service.js';

@injectable()
export class Application {
  private readonly app: Express = express();

  constructor(
    @inject(TYPES.Logger) private readonly logger: LoggerService,
    @inject(TYPES.Config) private readonly config: ConfigService,
    @inject(TYPES.OffersController) private readonly offersController: OffersController,
    @inject(TYPES.UsersController) private readonly usersController: UsersController,
    @inject(TYPES.CommentsController) private readonly commentsController: CommentsController,
    @inject(TYPES.ExceptionFilter) private readonly exceptionFilter: ExceptionFilter,
  ) {}

  public init(): void {
    this.registerMiddleware();
    this.offersController.initRoutes();
    this.usersController.initRoutes();
    this.commentsController.initRoutes();
    this.app.use(this.offersController.getRouter());
    this.app.use(this.commentsController.getRouter());
    this.app.use(this.usersController.getRouter());
    this.exceptionFilter.register(this.app);

    const port = this.config.get('port');
    this.app.listen(port, () => {
      this.logger.info('Application is listening', { port });
    });
  }

  private registerMiddleware(): void {
    this.app.use(cors());
    this.app.use(express.json());
    this.app.get('/img/avatar.svg', (_req, res) => res.sendFile(resolve('markup/img/avatar.svg')));
    this.app.use(express.static(resolve(this.config.get('uploadDirectory'))));
  }
}
