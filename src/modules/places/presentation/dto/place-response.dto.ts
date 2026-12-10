import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PlaceCategory } from '../../domain/place-category';

export class PlaceResponseDto {
  @ApiProperty({ example: 'plc_c4e18a90' })
  id: string;

  @ApiProperty({ example: 'Larcomar' })
  name: string;

  @ApiProperty({ example: 'Malecón de la Reserva 610, Miraflores' })
  address: string;

  @ApiProperty({ example: 'Miraflores' })
  district: string;

  @ApiProperty({ enum: PlaceCategory, example: PlaceCategory.LEISURE })
  category: PlaceCategory;

  @ApiPropertyOptional({ example: 'Ruta Costa Verde' })
  routeNote?: string;

  @ApiProperty({ example: -12.1317 })
  latitude: number;

  @ApiProperty({ example: -77.03 })
  longitude: number;
}
