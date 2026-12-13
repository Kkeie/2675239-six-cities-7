import asyncHandler from 'express-async-handler';
import type { Request } from 'express';
import { plainToInstance } from 'class-transformer';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import { TYPES } from '../const/tokens.js';
import { OfferRdo } from '../dto/offer.dto.js';
import { HttpError } from '../exception/http-error.js';
import type { OfferDocument } from '../models/offer.model.js';
import type { City } from '../types/offer.js';
import { OfferService } from '../service/offer.service.js';
import { SessionService } from '../service/session.service.js';
import { UserService } from '../service/user.service.js';
import { Controller } from './controller.js';

@injectable()
export class OffersController extends Controller {
  constructor(
    @inject(TYPES.OfferService) private readonly offerService: OfferService,
    @inject(TYPES.UserService) private readonly userService: UserService,
    @inject(TYPES.SessionService) private readonly sessionService: SessionService,
  ) {
    super();
  }

  protected configureRouter(): void {
    this.get('/offers', asyncHandler(async (req, res) => {
      const cityQuery = req.query.city;
      const city = typeof cityQuery === 'string' ? cityQuery as City : undefined;
      const limitQuery = req.query.limit;
      const requestedLimit = typeof limitQuery === 'string' ? Number(limitQuery) : 60;
      const limit = Number.isFinite(requestedLimit) ? Math.trunc(requestedLimit) : 60;
      const offers = await this.offerService.find(limit, city);
      const userId = this.sessionService.getUserId(req);
      this.ok(res, await this.toOfferRdos(offers, userId));
    }));

    this.get('/offers/premium/:city', asyncHandler(async (req, res) => {
      const offers = await this.offerService.findPremiumByCity(req.params.city as City);
      const userId = this.sessionService.getUserId(req);
      this.ok(res, await this.toOfferRdos(offers, userId));
    }));

    this.get('/offers/favorite', asyncHandler(async (req, res) => {
      const userId = this.requireUserId(req);
      const offers = await this.offerService.findFavorites(userId);
      this.ok(res, await this.toOfferRdos(offers, userId));
    }));

    this.post('/offers/:offerId/favorite', asyncHandler(async (req, res) => {
      const userId = this.requireUserId(req);
      const isUpdated = await this.userService.addFavorite(userId, req.params.offerId);
      if (!isUpdated) {
        throw new HttpError(StatusCodes.NOT_FOUND, 'Offer not found');
      }
      const offer = await this.findOffer(req.params.offerId);
      this.ok(res, this.toOfferRdo(offer, true));
    }));

    this.delete('/offers/:offerId/favorite', asyncHandler(async (req, res) => {
      const userId = this.requireUserId(req);
      const isUpdated = await this.userService.removeFavorite(userId, req.params.offerId);
      if (!isUpdated) {
        throw new HttpError(StatusCodes.NOT_FOUND, 'Offer not found');
      }
      const offer = await this.findOffer(req.params.offerId);
      this.ok(res, this.toOfferRdo(offer, false));
    }));

    this.get('/offers/:offerId', asyncHandler(async (req, res) => {
      const offer = await this.findOffer(req.params.offerId);
      const userId = this.sessionService.getUserId(req);
      const isFavorite = userId ? await this.isOfferFavorite(userId, offer) : false;
      this.ok(res, this.toOfferRdo(offer, isFavorite));
    }));
  }

  private requireUserId(req: Request): string {
    const userId = this.sessionService.getUserId(req);
    if (!userId) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Authentication is required');
    }
    return userId;
  }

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
    const offerData = {
      ...offer.toObject(),
      id: offer.id,
      isFavorite,
    };
    return plainToInstance(OfferRdo, offerData, { excludeExtraneousValues: true });
  }
}
