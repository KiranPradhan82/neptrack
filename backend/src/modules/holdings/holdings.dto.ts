import {
  IsString,
  IsOptional,
  IsInt,
  IsNumber,
  IsNotEmpty,
  MaxLength,
  Min,
  IsDateString,
  IsIn,
} from 'class-validator';

export class AddHoldingDto {
  @IsString()
  @IsNotEmpty()
  symbol: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  companyName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  sector?: string;

  @IsInt()
  @Min(1)
  quantity: number;

  @IsNumber()
  @Min(0)
  buyPrice: number;

  @IsDateString()
  @IsOptional()
  buyDate?: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  notes?: string;
}

export class UpdateHoldingDto {
  @IsInt()
  @IsOptional()
  @Min(1)
  quantity?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  buyPrice?: number;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  notes?: string;
}

export class AddTransactionDto {
  @IsString()
  @IsNotEmpty()
  @IsIn(['buy', 'sell', 'dividend'])
  type: 'buy' | 'sell' | 'dividend';

  @IsInt()
  @Min(1)
  quantity: number;

  @IsNumber()
  @Min(0)
  price: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  fees?: number;

  @IsDateString()
  date: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  notes?: string;
}