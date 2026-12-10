import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CancelRideDto {
  @ApiProperty({
    example: 'user-passenger-ana',
    description: 'ID del pasajero o del motociclista que cancela',
  })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiPropertyOptional({ example: 'Cambié de planes' })
  @IsOptional()
  @IsString()
  reason?: string;
}
