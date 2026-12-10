import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { RideStatus } from '../common/enums/ride-status.enum';
import {
  QUOTE_RIDE_EXAMPLE,
  REQUEST_RIDE_EXAMPLE,
} from '../common/swagger/examples';
import { AcceptRideDto } from './dto/accept-ride.dto';
import { CancelRideDto } from './dto/cancel-ride.dto';
import { QuoteResponseDto } from './dto/quote-response.dto';
import { QuoteRideDto } from './dto/quote-ride.dto';
import { RequestRideDto } from './dto/request-ride.dto';
import { Ride } from './entities/ride.entity';
import { RidesService } from './rides.service';

@ApiTags('rides')
@Controller('rides')
export class RidesController {
  constructor(private readonly ridesService: RidesService) {}

  @Post('quote')
  @ApiOperation({
    summary: 'Cotizar un viaje punto a punto',
    description:
      'Calcula distancia, tiempo y tarifa sin crear el viaje. Úsalo antes de solicitar.',
  })
  @ApiBody({
    type: QuoteRideDto,
    examples: {
      parque93ZonaT: {
        summary: 'Parque 93 → Zona T',
        value: QUOTE_RIDE_EXAMPLE,
      },
    },
  })
  @ApiCreatedResponse({ type: QuoteResponseDto })
  @ApiBadRequestResponse({ description: 'Origen o destino inválidos' })
  quote(@Body() dto: QuoteRideDto) {
    return this.ridesService.quote(dto);
  }

  @Post()
  @ApiOperation({
    summary: 'Solicitar un viaje de un punto a otro',
    description:
      'Crea una solicitud en estado REQUESTED. El pasajero no puede tener otro viaje activo.',
  })
  @ApiBody({
    type: RequestRideDto,
    examples: {
      parque93ZonaT: {
        summary: 'Parque 93 → Zona T',
        value: REQUEST_RIDE_EXAMPLE,
      },
    },
  })
  @ApiCreatedResponse({ type: Ride })
  @ApiBadRequestResponse({
    description: 'No es pasajero o ya tiene un viaje activo',
  })
  request(@Body() dto: RequestRideDto) {
    return this.ridesService.request(dto);
  }

  @Get()
  @ApiOperation({
    summary: 'Listar viajes',
    description: 'Devuelve todos los viajes, del más reciente al más antiguo.',
  })
  @ApiQuery({
    name: 'status',
    enum: RideStatus,
    required: false,
    description: 'Filtrar por estado del viaje',
  })
  @ApiOkResponse({ type: Ride, isArray: true })
  findAll(@Query('status') status?: RideStatus) {
    return this.ridesService.findAll(status);
  }

  @Get('pending')
  @ApiOperation({
    summary: 'Ver solicitudes pendientes',
    description:
      'Lista viajes REQUESTED. Si envías riderId, solo muestra los que están a radiusKm (5 por defecto) de su ubicación.',
  })
  @ApiQuery({
    name: 'riderId',
    required: false,
    example: 'user-rider-carlos',
    description: 'Filtra por cercanía a este motociclista',
  })
  @ApiQuery({
    name: 'radiusKm',
    required: false,
    example: 5,
    description: 'Radio de búsqueda en km. Por defecto 5.',
  })
  @ApiOkResponse({ type: Ride, isArray: true })
  @ApiBadRequestResponse({
    description: 'El usuario no es motero o no tiene ubicación',
  })
  findPending(
    @Query('riderId') riderId?: string,
    @Query('radiusKm') radiusKm?: string,
  ) {
    return this.ridesService.findPending(
      riderId,
      radiusKm ? Number(radiusKm) : undefined,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un viaje' })
  @ApiParam({ name: 'id', description: 'ID del viaje' })
  @ApiOkResponse({ type: Ride })
  @ApiNotFoundResponse({ description: 'Viaje no encontrado' })
  findOne(@Param('id') id: string) {
    return this.ridesService.findOne(id);
  }

  @Patch(':id/accept')
  @ApiOperation({
    summary: 'Aceptar la solicitud',
    description:
      'El motero toma el viaje. Debe tener moto registrada y no tener otro viaje activo.',
  })
  @ApiParam({ name: 'id', description: 'ID del viaje' })
  @ApiBody({
    type: AcceptRideDto,
    examples: {
      carlos: {
        summary: 'Carlos acepta',
        value: { riderId: 'user-rider-carlos' },
      },
    },
  })
  @ApiOkResponse({ type: Ride })
  @ApiNotFoundResponse({ description: 'Viaje no encontrado' })
  @ApiBadRequestResponse({
    description: 'El viaje ya no está disponible o el motero no puede aceptarlo',
  })
  accept(@Param('id') id: string, @Body() dto: AcceptRideDto) {
    return this.ridesService.accept(id, dto);
  }

  @Patch(':id/start')
  @ApiOperation({
    summary: 'Iniciar el viaje',
    description: 'Pasa de ACCEPTED a IN_PROGRESS. Solo el motero asignado.',
  })
  @ApiParam({ name: 'id', description: 'ID del viaje' })
  @ApiBody({
    type: AcceptRideDto,
    examples: {
      carlos: {
        summary: 'Carlos inicia',
        value: { riderId: 'user-rider-carlos' },
      },
    },
  })
  @ApiOkResponse({ type: Ride })
  @ApiNotFoundResponse({ description: 'Viaje no encontrado' })
  @ApiBadRequestResponse({ description: 'El viaje debe estar aceptado' })
  @ApiForbiddenResponse({ description: 'El viaje no está asignado a ese motero' })
  start(@Param('id') id: string, @Body() dto: AcceptRideDto) {
    return this.ridesService.start(id, dto.riderId);
  }

  @Patch(':id/complete')
  @ApiOperation({
    summary: 'Completar el viaje',
    description: 'Pasa de IN_PROGRESS a COMPLETED. Solo el motero asignado.',
  })
  @ApiParam({ name: 'id', description: 'ID del viaje' })
  @ApiBody({
    type: AcceptRideDto,
    examples: {
      carlos: {
        summary: 'Carlos completa',
        value: { riderId: 'user-rider-carlos' },
      },
    },
  })
  @ApiOkResponse({ type: Ride })
  @ApiNotFoundResponse({ description: 'Viaje no encontrado' })
  @ApiBadRequestResponse({ description: 'El viaje debe estar en curso' })
  @ApiForbiddenResponse({ description: 'El viaje no está asignado a ese motero' })
  complete(@Param('id') id: string, @Body() dto: AcceptRideDto) {
    return this.ridesService.complete(id, dto.riderId);
  }

  @Patch(':id/cancel')
  @ApiOperation({
    summary: 'Cancelar el viaje',
    description:
      'Puede cancelar el pasajero o el motero asignado. El pasajero no puede cancelar si ya está IN_PROGRESS.',
  })
  @ApiParam({ name: 'id', description: 'ID del viaje' })
  @ApiBody({
    type: CancelRideDto,
    examples: {
      pasajero: {
        summary: 'Cancela el pasajero',
        value: {
          userId: 'user-passenger-ana',
          reason: 'Cambié de planes',
        },
      },
    },
  })
  @ApiOkResponse({ type: Ride })
  @ApiNotFoundResponse({ description: 'Viaje no encontrado' })
  @ApiBadRequestResponse({ description: 'El viaje ya no se puede cancelar' })
  @ApiForbiddenResponse({ description: 'El viaje no te pertenece' })
  cancel(@Param('id') id: string, @Body() dto: CancelRideDto) {
    return this.ridesService.cancel(id, dto);
  }
}
