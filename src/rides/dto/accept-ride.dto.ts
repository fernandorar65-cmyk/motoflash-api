import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class AcceptRideDto {
  @ApiProperty({
    example: 'user-rider-carlos',
    description: 'ID del motociclista',
  })
  @IsString()
  @IsNotEmpty()
  riderId: string;
}
