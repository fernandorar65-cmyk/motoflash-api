import { ApiProperty } from '@nestjs/swagger';

export class Location {
  @ApiProperty({ example: 4.6761, description: 'Latitud' })
  lat: number;

  @ApiProperty({ example: -74.0483, description: 'Longitud' })
  lng: number;

  @ApiProperty({ example: 'Parque de la 93, Bogotá' })
  address: string;
}
