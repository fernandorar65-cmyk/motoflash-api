import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { LocationDto } from '../../../../common/presentation/location.dto';
import { UserRole } from '../../domain/user-role';

export class CreateUserDto {
  @ApiProperty({ example: 'Ana Pérez', description: 'Nombre completo' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    example: '+57 300 123 4567',
    description: 'Teléfono de contacto',
  })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({
    enum: UserRole,
    example: UserRole.PASSENGER,
    description: 'PASSENGER pide viajes. RIDER los acepta.',
  })
  @IsEnum(UserRole)
  role: UserRole;

  @ApiPropertyOptional({
    type: LocationDto,
    description: 'Ubicación actual. Recomendada para moteros.',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => LocationDto)
  currentLocation?: LocationDto;
}
