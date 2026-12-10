import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LocationDto } from '../../../../common/presentation/location.dto';
import { UserRole } from '../../domain/user-role';

export class UserResponseDto {
  @ApiProperty({ example: 'user-passenger-ana' })
  id: string;

  @ApiProperty({ example: 'Ana Pérez' })
  name: string;

  @ApiProperty({ example: '+57 300 111 2222' })
  phone: string;

  @ApiProperty({ enum: UserRole, example: UserRole.PASSENGER })
  role: UserRole;

  @ApiProperty({ example: 4.9, description: 'Calificación promedio (1 a 5)' })
  rating: number;

  @ApiPropertyOptional({ type: LocationDto })
  currentLocation?: LocationDto;

  @ApiProperty({ example: '2026-12-09T05:30:00.000Z' })
  createdAt: Date;
}
