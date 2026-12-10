import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LocationDto } from '../../../../common/presentation/location.dto';
import { RideStatus } from '../../domain/ride-status';

export class RideRatingResponseDto {
  @ApiProperty({ example: 5, minimum: 1, maximum: 5 })
  stars: number;

  @ApiPropertyOptional({ example: 'Llegó rápido' })
  comment?: string;
}

export class RideResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'user-passenger-ana' })
  passengerId: string;

  @ApiPropertyOptional({ example: 'user-rider-carlos' })
  riderId?: string;

  @ApiPropertyOptional({ example: 'moto-carlos-1' })
  motorcycleId?: string;

  @ApiProperty({ type: LocationDto })
  origin: LocationDto;

  @ApiProperty({ type: LocationDto })
  destination: LocationDto;

  @ApiProperty({ enum: RideStatus, example: RideStatus.REQUESTED })
  status: RideStatus;

  @ApiProperty({ example: 1.12, description: 'Distancia estimada en km' })
  distanceKm: number;

  @ApiProperty({ example: 4, description: 'Duración estimada en minutos' })
  durationMin: number;

  @ApiProperty({ example: 4292, description: 'Tarifa estimada' })
  estimatedFare: number;

  @ApiProperty({ example: 'COP' })
  currency: string;

  @ApiProperty({ example: '2026-12-09T05:30:00.000Z' })
  createdAt: Date;

  @ApiPropertyOptional()
  acceptedAt?: Date;

  @ApiPropertyOptional()
  startedAt?: Date;

  @ApiPropertyOptional()
  completedAt?: Date;

  @ApiPropertyOptional()
  cancelledAt?: Date;

  @ApiPropertyOptional({ example: 'Cambié de planes' })
  cancelReason?: string;

  @ApiPropertyOptional({ type: RideRatingResponseDto })
  rating?: RideRatingResponseDto;
}
