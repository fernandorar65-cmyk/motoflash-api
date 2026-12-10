import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { PlaceCategory } from '../domain/place-category';
import { PlacesService } from '../application/places.service';
import { ListPlacesQueryDto } from './dto/list-places-query.dto';
import { PlaceResponseDto } from './dto/place-response.dto';

@ApiTags('places')
@Controller('places')
export class PlacesController {
  constructor(private readonly placesService: PlacesService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar o buscar lugares',
    description:
      'Catálogo de Lima. Filtra por texto (nombre, dirección o distrito), categoría y un id a excluir.',
  })
  @ApiQuery({ name: 'q', required: false, example: 'larcomar' })
  @ApiQuery({ name: 'excludeId', required: false, example: 'plc_91e0c4a1' })
  @ApiQuery({ name: 'category', required: false, enum: PlaceCategory })
  @ApiOkResponse({ type: PlaceResponseDto, isArray: true })
  list(@Query() query: ListPlacesQueryDto) {
    return this.placesService.list(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un lugar' })
  @ApiParam({ name: 'id', example: 'plc_c4e18a90' })
  @ApiOkResponse({ type: PlaceResponseDto })
  @ApiNotFoundResponse({ description: 'Lugar no encontrado' })
  findOne(@Param('id') id: string) {
    return this.placesService.findOne(id);
  }
}
