import asyncHandler from 'express-async-handler';
import { plainToInstance } from 'class-transformer';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import { TYPES } from '../const/tokens.js';
import { OfferRdo, OfferQueryDto, PremiumOfferParamsDto } from '../dto/offer.dto.js';
import { HttpError } from '../exception/http-error.js';
import type { OfferDocument } from '../models/offer.model.js';
import { OfferService } from '../service/offer.service.js';
import { SessionService } from '../service/session.service.js';
import { UserService } from '../service/user.service.js';
import { ValidateDtoMiddleware } from '../middleware/validate-dto.middleware.js';
import type { MiddlewareInterface } from '../types/middleware.interface.js';
import type { City } from '../types/offer.js';
import { ValidateObjectIdMiddleware } from '../middleware/validate-object-id.middleware.js';
import { Controller } from './controller.js';

@injectable()
export class OffersController extends Controller {
  private readonly offerIdMiddleware: MiddlewareInterface;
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
  }

  protected configureRouter(): void {
    this.getRoute('/offers', this.index, [this.validateOfferQuery]);
    this.getRoute('/offers/premium/:city', this.premium, [this.validatePremiumParams]);
    this.getRoute('/offers/favorite', this.indexFavorites);
    this.postRoute('/offers/:offerId/favorite', this.addFavorite, [this.offerIdMiddleware]);
    this.deleteRoute('/offers/:offerId/favorite', this.deleteFavorite, [this.offerIdMiddleware]);
    this.getRoute('/offers/:offerId', this.show, [this.offerIdMiddleware]);
  }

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

  private readonly indexFavorites = asyncHandler(async (req, res) => {
    const userId = this.sessionService.getUserId(req);
    const offers = userId ? await this.offerService.findFavorites(userId) : [];
    this.ok(res, await this.toOfferRdos(offers, userId));
  });

  private readonly addFavorite = asyncHandler(async (req, res) => {
    const offer = await this.findOffer(req.params.offerId);
    const userId = this.sessionService.getUserId(req);
    if (userId) {
      await this.userService.addFavorite(userId, req.params.offerId);
    }
    const isFavorite = userId ? await this.isOfferFavorite(userId, offer) : false;
    this.ok(res, this.toOfferRdo(offer, isFavorite));
  });

  private readonly deleteFavorite = asyncHandler(async (req, res) => {
    const offer = await this.findOffer(req.params.offerId);
    const userId = this.sessionService.getUserId(req);
    if (userId) {
      await this.userService.removeFavorite(userId, req.params.offerId);
    }
    const isFavorite = userId ? await this.isOfferFavorite(userId, offer) : false;
    this.ok(res, this.toOfferRdo(offer, isFavorite));
  });

  private readonly show = asyncHandler(async (req, res) => {
    const offer = await this.findOffer(req.params.offerId);
    const userId = this.sessionService.getUserId(req);
    const isFavorite = userId ? await this.isOfferFavorite(userId, offer) : false;
    this.ok(res, this.toOfferRdo(offer, isFavorite));
  });

  private async findOffer(offerId: string): Promise<OfferDocument> {
    const offer = await this.offerService.findById(offerId);
    if (!offer) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Offer not found');
    }
    return offer;
  }

  private async toOfferRdos(offers: OfferDocument[], userId?: string): Promise<OfferRdo[]> {
    const user = userId ? await this.userService.findById(userId) : null;
    const favoriteIds = new Set(user?.favoriteOffers.map((id) => id.toString()) ?? []);
    return offers.map((offer) => this.toOfferRdo(offer, favoriteIds.has(offer.id)));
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
