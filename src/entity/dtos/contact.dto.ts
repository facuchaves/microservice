import { Type } from 'class-transformer';
import { IsEmail, IsOptional, IsString, ValidateNested } from 'class-validator';

export class ContactDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  phone?: string | null;
}

export class ContactFieldDto {
  @ValidateNested()
  @Type(() => ContactDto)
  contact: ContactDto;
}
