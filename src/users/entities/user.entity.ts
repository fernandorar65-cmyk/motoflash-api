import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '../../common/enums/user-role.enum';
import { Location } from '../../common/models/location';

export class User {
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

  @ApiPropertyOptional({ type: Location })
  currentLocation?: Location;

  @ApiProperty({ example: '2026-12-09T05:30:00.000Z' })
  createdAt: Date;
}
