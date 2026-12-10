import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PlaceCategory } from '../../domain/place-category';

export class ListPlacesQueryDto {
  @ApiPropertyOptional({
    description: 'Texto en nombre, dirección o distrito',
    example: 'miraflores',
  })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({
    description:
      'Omite este lugar. Sirve para que el destino no sea el origen.',
    example: 'plc_91e0c4a1',
  })
  @IsOptional()
  @IsString()
  excludeId?: string;

  @ApiPropertyOptional({ enum: PlaceCategory, example: PlaceCategory.LEISURE })
  @IsOptional()
  @IsEnum(PlaceCategory)
  category?: PlaceCategory;
}
