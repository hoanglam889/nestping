import { IsString, IsNotEmpty, IsEnum, IsOptional, IsObject } from 'class-validator';

export class CreateNotificationChannelDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEnum(['EMAIL', 'TELEGRAM'])
  type: 'EMAIL' | 'TELEGRAM';

  @IsString()
  @IsNotEmpty()
  destination: string;

  @IsObject()
  @IsOptional()
  config?: object | null;

  @IsOptional()
  isActive?: boolean;
}
