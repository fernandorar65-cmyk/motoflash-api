import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class MotorcycleResponseDto {
  @ApiProperty({ example: 'moto-carlos-1' })
  id: string;

  @ApiProperty({ example: 'user-rider-carlos' })
  riderId: string;

  @ApiProperty({ example: 'ABC12D' })
  plate: string;

  @ApiProperty({ example: 'Yamaha' })
  brand: string;

  @ApiProperty({ example: 'FZ 2.0' })
  model: string;

  @ApiProperty({ example: 'Negra' })
  color: string;

  @ApiPropertyOptional({ example: 2023 })
  year?: number;

  @ApiProperty({ example: '2026-12-09T05:30:00.000Z' })
  createdAt: Date;
}
