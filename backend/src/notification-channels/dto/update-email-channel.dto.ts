import { IsEmail, IsOptional, IsBoolean } from 'class-validator';

export class UpdateEmailChannelDto {
  @IsEmail({}, { message: 'Email không đúng định dạng' })
  @IsOptional()
  destination?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
