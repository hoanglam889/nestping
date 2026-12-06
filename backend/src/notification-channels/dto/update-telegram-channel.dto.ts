import { IsString, IsNotEmpty, IsOptional, IsBoolean } from 'class-validator';

export class UpdateTelegramChannelDto {
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  destination?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
