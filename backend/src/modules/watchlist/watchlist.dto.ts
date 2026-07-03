import { IsString, IsOptional, IsNotEmpty, MaxLength } from 'class-validator';

export class AddToWatchlistDto {
  @IsString()
  @IsNotEmpty()
  symbol: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  groupName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  notes?: string;
}

export class UpdateWatchlistDto {
  @IsString()
  @IsOptional()
  @MaxLength(100)
  groupName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  notes?: string;
}