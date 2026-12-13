import { Expose, Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';
import type { City, Goods, OfferType } from '../types/offer.js';
import { UserRdo } from './user.dto.js';

const CITIES: City[] = ['Paris', 'Cologne', 'Brussels', 'Amsterdam', 'Hamburg', 'Dusseldorf'];

export class OfferQueryDto {
  @Expose()
  @IsOptional()
  @IsIn(CITIES)
  public city?: City;

  @Expose()
  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined) {
      return undefined;
    }
    return typeof value === 'string' ? Number(value) : Number.NaN;
  })
  @IsInt()
  @Min(1)
  public limit?: number;
}

export class PremiumOfferParamsDto {
  @Expose()
  @IsIn(CITIES)
  public city!: City;
}

export class OfferRdo {
  @Expose()
  public id!: string;

  @Expose()
  public title!: string;

  @Expose()
  public description!: string;

  @Expose()
  public publicationDate!: Date;

  @Expose()
  public city!: City;

  @Expose()
  public previewImage!: string;

  @Expose()
  public images!: string[];

  @Expose()
  public isPremium!: boolean;

  @Expose()
  public isFavorite!: boolean;

  @Expose()
  public type!: OfferType;

  @Expose()
  public rooms!: number;

  @Expose()
  public guests!: number;

  @Expose()
  public price!: number;

  @Expose()
  public goods!: Goods[];

  @Expose()
  @Type(() => UserRdo)
  public author!: UserRdo;

  @Expose()
  public rating!: number;
}
