import { IsInt, IsString } from 'class-validator';

export class UploadEntityImageDto {
  @IsInt()
  entityId: number;

  @IsString()
  filename: string;

  @IsString()
  mimeType: string;

  @IsString()
  contentBase64: string;
}
