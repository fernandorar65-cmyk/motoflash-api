import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateMotorcycleDto {
  @ApiProperty({
    example: 'user-rider-carlos',
    description: 'ID del motociclista dueño de la moto',
  })
  @IsString()
  @IsNotEmpty()
  riderId: string;

  @ApiProperty({ example: 'ABC12D' })
  @IsString()
  @IsNotEmpty()
  plate: string;

  @ApiProperty({ example: 'Yamaha' })
  @IsString()
  @IsNotEmpty()
  brand: string;

  @ApiProperty({ example: 'FZ 2.0' })
  @IsString()
  @IsNotEmpty()
  model: string;

  @ApiProperty({ example: 'Negra' })
  @IsString()
  @IsNotEmpty()
  color: string;

  @ApiPropertyOptional({ example: 2023 })
  @IsOptional()
  @IsInt()
  @Min(1990)
  @Max(new Date().getFullYear() + 1)
  year?: number;
}
