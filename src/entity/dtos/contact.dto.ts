import { IsEmail, IsOptional, IsString } from 'class-validator';

export class ContactDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  phone?: string | null;
}
