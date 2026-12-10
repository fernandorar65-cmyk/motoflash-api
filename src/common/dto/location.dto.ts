import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsString, Max, Min } from 'class-validator';

export class LocationDto {
  @ApiProperty({ example: 4.6761, description: 'Latitud' })
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat: number;

  @ApiProperty({ example: -74.0483, description: 'Longitud' })
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng: number;

  @ApiProperty({ example: 'Parque de la 93, Bogotá' })
  @IsString()
  @IsNotEmpty()
  address: string;
}
