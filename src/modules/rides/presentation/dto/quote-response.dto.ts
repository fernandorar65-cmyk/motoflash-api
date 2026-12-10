import { ApiProperty } from '@nestjs/swagger';

export class QuoteResponseDto {
  @ApiProperty({ example: 1.12, description: 'Distancia estimada en km' })
  distanceKm: number;

  @ApiProperty({ example: 4, description: 'Duración estimada en minutos' })
  durationMin: number;

  @ApiProperty({ example: 4292, description: 'Tarifa estimada' })
  estimatedFare: number;

  @ApiProperty({ example: 'COP' })
  currency: string;
}
