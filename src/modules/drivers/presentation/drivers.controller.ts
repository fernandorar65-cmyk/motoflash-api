import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { DriversService } from '../application/drivers.service';
import { NearbyDriverResponseDto } from './dto/nearby-driver-response.dto';
import { NearbyDriversQueryDto } from './dto/nearby-drivers-query.dto';

@ApiTags('drivers')
@Controller('drivers')
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

  @Get('nearby')
  @ApiOperation({
    summary: 'Pilotos disponibles cerca de un origen',
    description:
      'Solo availability=available. Orden: menor distancia y, a igualdad, mayor calificación. No incluye teléfono ni documento.',
  })
  @ApiQuery({ name: 'lat', example: -12.1196 })
  @ApiQuery({ name: 'lng', example: -77.0336 })
  @ApiQuery({ name: 'radiusKm', required: false, example: 5 })
  @ApiOkResponse({ type: NearbyDriverResponseDto, isArray: true })
  @ApiBadRequestResponse({ description: 'Coordenadas inválidas' })
  nearby(@Query() query: NearbyDriversQueryDto) {
    return this.driversService.listNearby(
      { lat: query.lat, lng: query.lng },
      query.radiusKm,
    );
  }
}
