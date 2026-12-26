import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { EntityStatus } from '../entities/entity-status.enum';
import { ContactDto } from './contact.dto';

export class CreateGenericEntityDto {
  @IsString()
  name: string;

  @IsInt()
  @Min(0)
  @Max(100)
  score: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @IsBoolean()
  active: boolean;

  @IsEnum(EntityStatus)
  status: EntityStatus;

  @IsOptional()
  @IsDateString()
  dueDate?: string | null;

  @ValidateNested()
  @Type(() => ContactDto)
  contact: ContactDto;
}
