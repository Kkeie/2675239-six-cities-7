import { StatusCodes } from 'http-status-codes';
import { HttpError } from '../exception/http-error.js';
import asyncHandler from 'express-async-handler';
import { plainToInstance } from 'class-transformer';
import { inject, injectable } from 'inversify';
import { TYPES } from '../const/tokens.js';
import { OfferInputDto, OfferListRdo, OfferRdo, OfferQueryDto, PremiumOfferParamsDto } from '../dto/offer.dto.js';
import type { OfferDocument } from '../models/offer.model.js';
import { OfferService } from '../service/offer.service.js';
import { SessionService } from '../service/session.service.js';
import { UserService } from '../service/user.service.js';
import { ValidateDtoMiddleware } from '../middleware/validate-dto.middleware.js';
import { DocumentExistsMiddleware } from '../middleware/document-exists.middleware.js';
import { PrivateRouteMiddleware } from '../middleware/private-route.middleware.js';
import type { MiddlewareInterface } from '../types/middleware.interface.js';
import type { City } from '../types/offer.js';
import { ValidateObjectIdMiddleware } from '../middleware/validate-object-id.middleware.js';
import { Controller } from './controller.js';

@injectable()
export class OffersController extends Controller {
  private readonly offerIdMiddleware: MiddlewareInterface;
  private readonly offerExistsMiddleware: MiddlewareInterface;
  private readonly privateRouteMiddleware: MiddlewareInterface;
  private readonly validateOfferQuery = new ValidateDtoMiddleware(OfferQueryDto, 'query');
  private readonly validatePremiumParams = new ValidateDtoMiddleware(PremiumOfferParamsDto, 'params');

  constructor(
    @inject(TYPES.OfferService) private readonly offerService: OfferService,
    @inject(TYPES.UserService) private readonly userService: UserService,
    @inject(TYPES.SessionService) private readonly sessionService: SessionService,
    @inject(TYPES.ValidateObjectIdMiddleware) objectIdMiddleware: ValidateObjectIdMiddleware,
  ) {
    super();
    this.offerIdMiddleware = objectIdMiddleware;
    this.offerExistsMiddleware = new DocumentExistsMiddleware(
      offerService,
      (req) => req.params.offerId,
      'Offer',
      'offer',
    );
    this.privateRouteMiddleware = new PrivateRouteMiddleware(this.sessionService);
  }

  protected configureRouter(): void {
    const ownerOnly = [this.privateRouteMiddleware, this.offerIdMiddleware, this.offerExistsMiddleware, this.checkAuthor];
    this.postRoute('/offers', this.create, [this.privateRouteMiddleware, new ValidateDtoMiddleware(OfferInputDto)]);
    this.patchRoute('/offers/:offerId', this.update, [
      ...ownerOnly,
      new ValidateDtoMiddleware(OfferInputDto, 'body', true),
    ]);
    this.deleteRoute('/offers/:offerId', this.remove, ownerOnly);
    this.getRoute('/offers', this.index, [this.validateOfferQuery]);
    this.getRoute('/offers/premium/:city', this.premium, [this.validatePremiumParams]);
    this.getRoute('/offers/favorite', this.indexFavorites, [this.privateRouteMiddleware]);
    this.postRoute('/offers/:offerId/favorite', this.addFavorite, [
      this.privateRouteMiddleware,
      this.offerIdMiddleware,
      this.offerExistsMiddleware,
    ]);
    this.deleteRoute('/offers/:offerId/favorite', this.deleteFavorite, [
      this.privateRouteMiddleware,
      this.offerIdMiddleware,
      this.offerExistsMiddleware,
    ]);
    this.getRoute('/offers/:offerId', this.show, [
      this.offerIdMiddleware,
      this.offerExistsMiddleware,
    ]);
  }

  private readonly checkAuthor: MiddlewareInterface = {
    execute: (_req, res, next) => {
      const offer = res.locals.offer as OfferDocument;
      if (offer.author?._id.toString() !== res.locals.userId) {
        next(new HttpError(StatusCodes.FORBIDDEN, 'Only the author can change this offer'));
        return;
      }
      next();
    },
  };

  private readonly create = asyncHandler(async (req, res) => {
    const dto = req.body as OfferInputDto;
    const offer = await this.offerService.create({
      ...dto,
      publicationDate: new Date(dto.publicationDate),
      author: res.locals.userId,
    });
    this.created(res, this.toOfferRdo(offer, false));
  });

  private readonly update = asyncHandler(async (req, res) => {
    const { publicationDate, ...changes } = req.body as Partial<OfferInputDto>;
    const userId = res.locals.userId as string;
    const offer = await this.offerService.update(req.params.offerId, userId, {
      ...changes,
      ...(publicationDate && { publicationDate: new Date(publicationDate) }),
    });
    if (!offer) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Offer not found');
    }
    this.ok(res, this.toOfferRdo(offer, await this.isOfferFavorite(userId, offer)));
  });

  private readonly remove = asyncHandler(async (req, res) => {
    if (!await this.offerService.delete(req.params.offerId, res.locals.userId)) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Offer not found');
    }
    this.noContent(res);
  });

  private readonly index = asyncHandler(async (req, res) => {
    const cityQuery = req.query.city;
    const city = typeof cityQuery === 'string' ? cityQuery as City : undefined;
    const limitQuery = req.query.limit;
    const requestedLimit = typeof limitQuery === 'string' ? Number(limitQuery) : 60;
    const limit = Number.isFinite(requestedLimit) ? Math.trunc(requestedLimit) : 60;
    const offers = await this.offerService.find(limit, city);
    const userId = this.sessionService.getUserId(req);
    this.ok(res, await this.toOfferRdos(offers, userId));
  });

  private readonly premium = asyncHandler(async (req, res) => {
    const offers = await this.offerService.findPremiumByCity(req.params.city as City);
    const userId = this.sessionService.getUserId(req);
    this.ok(res, await this.toOfferRdos(offers, userId));
  });

  private readonly indexFavorites = asyncHandler(async (_req, res) => {
    const userId = res.locals.userId as string;
    const offers = await this.offerService.findFavorites(userId);
    this.ok(res, await this.toOfferRdos(offers, userId));
  });

  private readonly addFavorite = asyncHandler(async (_req, res) => {
    const offer = res.locals.offer as OfferDocument;
    const userId = res.locals.userId as string;
    await this.userService.addFavorite(userId, offer.id);
    const isFavorite = await this.isOfferFavorite(userId, offer);
    this.ok(res, this.toOfferRdo(offer, isFavorite));
  });

  private readonly deleteFavorite = asyncHandler(async (_req, res) => {
    const offer = res.locals.offer as OfferDocument;
    const userId = res.locals.userId as string;
    await this.userService.removeFavorite(userId, offer.id);
    const isFavorite = await this.isOfferFavorite(userId, offer);
    this.ok(res, this.toOfferRdo(offer, isFavorite));
  });

  private readonly show = asyncHandler(async (req, res) => {
    const offer = res.locals.offer as OfferDocument;
    const userId = this.sessionService.getUserId(req);
    const isFavorite = userId ? await this.isOfferFavorite(userId, offer) : false;
    this.ok(res, this.toOfferRdo(offer, isFavorite));
  });

  private async toOfferRdos(offers: OfferDocument[], userId?: string): Promise<OfferListRdo[]> {
    const user = userId ? await this.userService.findById(userId) : null;
    const favoriteIds = new Set(user?.favoriteOffers.map((id) => id.toString()) ?? []);
    return offers.map((offer) => plainToInstance(OfferListRdo, {
      ...offer.toObject(),
      id: offer.id,
      isFavorite: favoriteIds.has(offer.id),
    }, { excludeExtraneousValues: true }));
  }

  private async isOfferFavorite(userId: string, offer: OfferDocument): Promise<boolean> {
    const user = await this.userService.findById(userId);
    return user?.favoriteOffers.some((favoriteId) => favoriteId.toString() === offer.id) ?? false;
  }

  private toOfferRdo(offer: OfferDocument, isFavorite: boolean): OfferRdo {
    return plainToInstance(OfferRdo, {
      ...offer.toObject(),
      id: offer.id,
      isFavorite,
    }, { excludeExtraneousValues: true });
  }
}
