import {
  IsString,
  IsOptional,
  IsNumber,
  IsNotEmpty,
  IsIn,
  IsBoolean,
  Min,
} from 'class-validator';

export class CreateAlertDto {
  @IsString()
  @IsNotEmpty()
  symbol: string;

  @IsString()
  @IsNotEmpty()
  @IsIn(['above', 'below', 'percent_change'])
  alertType: 'above' | 'below' | 'percent_change';

  @IsNumber()
  @IsOptional()
  @Min(0)
  targetPrice?: number;

  @IsNumber()
  @IsOptional()
  targetPercent?: number;
}

export class UpdateAlertDto {
  @IsNumber()
  @IsOptional()
  @Min(0)
  targetPrice?: number;

  @IsNumber()
  @IsOptional()
  targetPercent?: number;

  @IsString()
  @IsOptional()
  @IsIn(['above', 'below', 'percent_change'])
  alertType?: 'above' | 'below' | 'percent_change';

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}