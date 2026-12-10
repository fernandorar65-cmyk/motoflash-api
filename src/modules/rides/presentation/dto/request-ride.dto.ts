import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNotEmpty, IsString, ValidateNested } from 'class-validator';
import { LocationDto } from '../../../../common/presentation/location.dto';

export class RequestRideDto {
  @ApiProperty({
    example: 'user-passenger-ana',
    description: 'ID del pasajero que solicita el viaje',
  })
  @IsString()
  @IsNotEmpty()
  passengerId: string;

  @ApiProperty({
    type: LocationDto,
    description: 'Punto de origen',
    example: {
      lat: 4.6761,
      lng: -74.0483,
      address: 'Parque de la 93, Bogotá',
    },
  })
  @ValidateNested()
  @Type(() => LocationDto)
  origin: LocationDto;

  @ApiProperty({
    type: LocationDto,
    description: 'Punto de destino',
    example: {
      lat: 4.6686,
      lng: -74.0546,
      address: 'Zona T, Bogotá',
    },
  })
  @ValidateNested()
  @Type(() => LocationDto)
  destination: LocationDto;
}
