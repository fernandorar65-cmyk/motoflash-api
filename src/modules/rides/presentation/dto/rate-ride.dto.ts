import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class RateRideDto {
  @ApiProperty({ example: 'user-passenger-ana' })
  @IsString()
  @IsNotEmpty()
  passengerId: string;

  @ApiProperty({ example: 5, minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  stars: number;

  @ApiPropertyOptional({ example: 'Llegó rápido' })
  @IsOptional()
  @IsString()
  comment?: string;
}
