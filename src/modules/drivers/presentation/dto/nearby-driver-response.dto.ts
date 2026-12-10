import { ApiProperty } from '@nestjs/swagger';
import { DriverAvailability } from '../../domain/driver-availability';

export class DriverMotorcycleResponseDto {
  @ApiProperty({ example: 'Honda CB 190R' })
  model: string;

  @ApiProperty({ example: 'Negro' })
  color: string;

  @ApiProperty({ example: 190 })
  engineCc: number;

  @ApiProperty({ example: 'Ágil en el tráfico' })
  highlight: string;
}

export class NearbyDriverResponseDto {
  @ApiProperty({ example: 'drv_4c8a1e20' })
  id: string;

  @ApiProperty({ example: 'Marco Rivas' })
  name: string;

  @ApiProperty({ example: '4872-LA' })
  plate: string;

  @ApiProperty({ example: 4.98 })
  rating: number;

  @ApiProperty({ example: 2410 })
  completedTrips: number;

  @ApiProperty({ example: 0.4, description: 'Distancia al origen, en km' })
  distanceKm: number;

  @ApiProperty({
    enum: DriverAvailability,
    example: DriverAvailability.AVAILABLE,
  })
  availability: DriverAvailability;

  @ApiProperty({ type: DriverMotorcycleResponseDto })
  motorcycle: DriverMotorcycleResponseDto;
}
