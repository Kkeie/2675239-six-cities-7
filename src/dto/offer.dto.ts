import { Expose, Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsDefined, IsIn, IsInt, IsISO8601,
  IsLatitude, IsLongitude, IsNumber, IsObject, IsOptional, IsString, Length, Matches,
  Max, Min, ValidateNested,
} from 'class-validator';
import type { City, Goods, Location, OfferType } from '../types/offer.js';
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
  @Max(2147483647)
  public limit?: number;
}

export class PremiumOfferParamsDto {
  @Expose()
  @IsIn(CITIES)
  public city!: City;
}

const IMAGE_REFERENCE = /^(?:https?:\/\/[^/\s]+\/[^\s?#]+|\/?(?![a-z]+:|\/)[^\s?#]+\.[a-z\d]{2,5})(?:[?#]\S*)?$/i;
const GOODS: Goods[] = [
  'Breakfast', 'Air conditioning', 'Laptop friendly workspace', 'Baby seat', 'Washer', 'Towels', 'Fridge',
];

class LocationDto implements Location {
  @Expose()
  @IsDefined()
  @IsNumber()
  @IsLatitude()
  public latitude!: number;

  @Expose()
  @IsDefined()
  @IsNumber()
  @IsLongitude()
  public longitude!: number;
}

export class OfferInputDto {
  @Expose()
  @IsString()
  @Length(10, 100)
  public title!: string;

  @Expose()
  @IsString()
  @Length(20, 1024)
  public description!: string;

  @Expose()
  @IsISO8601({ strict: true })
  public publicationDate!: string;

  @Expose()
  @IsIn(CITIES)
  public city!: City;

  @Expose()
  @Matches(IMAGE_REFERENCE)
  public previewImage!: string;

  @Expose()
  @IsArray()
  @ArrayMinSize(6)
  @ArrayMaxSize(6)
  @Matches(IMAGE_REFERENCE, { each: true })
  public images!: string[];

  @Expose()
  @IsBoolean()
  public isPremium!: boolean;

  @Expose()
  @IsIn(['apartment', 'house', 'room', 'hotel'])
  public type!: OfferType;

  @Expose()
  @IsInt()
  @Min(1)
  @Max(8)
  public rooms!: number;

  @Expose()
  @IsInt()
  @Min(1)
  @Max(10)
  public guests!: number;

  @Expose()
  @IsInt()
  @Min(100)
  @Max(100000)
  public price!: number;

  @Expose()
  @IsArray()
  @ArrayMinSize(1)
  @IsIn(GOODS, { each: true })
  public goods!: Goods[];

  @Expose()
  @IsObject()
  @ValidateNested()
  @Type(() => LocationDto)
  public location!: LocationDto;
}

export class OfferListRdo {
  @Expose()
  public id!: string;

  @Expose()
  public title!: string;

  @Expose()
  public publicationDate!: Date;

  @Expose()
  public city!: City;

  @Expose()
  public previewImage!: string;

  @Expose()
  public isPremium!: boolean;

  @Expose()
  public isFavorite!: boolean;

  @Expose()
  public type!: OfferType;

  @Expose()
  public price!: number;

  @Expose()
  public rating!: number;

  @Expose()
  public commentsCount!: number;
}

export class OfferRdo extends OfferListRdo {
  @Expose()
  public description!: string;

  @Expose()
  public images!: string[];

  @Expose()
  public rooms!: number;

  @Expose()
  public guests!: number;

  @Expose()
  public goods!: Goods[];

  @Expose()
  @Type(() => LocationDto)
  public location!: Location;

  @Expose()
  @Type(() => UserRdo)
  public author!: UserRdo;
}
