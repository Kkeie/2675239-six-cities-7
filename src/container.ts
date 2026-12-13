import 'reflect-metadata';
import { Container } from 'inversify';
import { Application } from './application.js';
import { ConfigService } from './config/config.service.js';
import { TYPES } from './const/tokens.js';
import { LoggerService } from './service/logger.service.js';
import { DatabaseService } from './service/database.service.js';
import { UserService } from './service/user.service.js';
import { OfferService } from './service/offer.service.js';
import { CommentService } from './service/comment.service.js';
import { OfferImportService } from './service/offer-import.service.js';
import { OffersController } from './controller/offers.controller.js';
import { UsersController } from './controller/users.controller.js';
import { SessionService } from './service/session.service.js';
import { ExceptionFilter } from './exception/exception.filter.js';
import { CommentsController } from './controller/comments.controller.js';
import { ValidateObjectIdMiddleware } from './middleware/validate-object-id.middleware.js';

const container = new Container();

container.bind<Application>(TYPES.Application).to(Application).inSingletonScope();
container.bind<LoggerService>(TYPES.Logger).to(LoggerService).inSingletonScope();
container.bind<ConfigService>(TYPES.Config).to(ConfigService).inSingletonScope();
container.bind<DatabaseService>(TYPES.Database).to(DatabaseService).inSingletonScope();
container.bind<UserService>(TYPES.UserService).to(UserService).inSingletonScope();
container.bind<OfferService>(TYPES.OfferService).to(OfferService).inSingletonScope();
container.bind<CommentService>(TYPES.CommentService).to(CommentService).inSingletonScope();
container.bind<OfferImportService>(TYPES.OfferImportService).to(OfferImportService).inSingletonScope();
container.bind<OffersController>(TYPES.OffersController).to(OffersController).inSingletonScope();
container.bind<UsersController>(TYPES.UsersController).to(UsersController).inSingletonScope();
container.bind<SessionService>(TYPES.SessionService).to(SessionService).inSingletonScope();
container.bind<ExceptionFilter>(TYPES.ExceptionFilter).to(ExceptionFilter).inSingletonScope();
container.bind<CommentsController>(TYPES.CommentsController).to(CommentsController).inSingletonScope();
container.bind<ValidateObjectIdMiddleware>(TYPES.ValidateObjectIdMiddleware).to(ValidateObjectIdMiddleware).inSingletonScope();

export { container };
