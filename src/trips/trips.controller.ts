import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { Roles } from '../common/auth/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { TripsService } from './trips.service';

@ApiBearerAuth()
@ApiTags('trips')
@Controller('trips')
export class TripsController {
  constructor(private readonly tripsService: TripsService) {}

  @Post()
  @Roles(UserRole.PASSENGER)
  @ApiOperation({ summary: 'Confirmar viaje a partir de un quote vigente' })
  create(
    @CurrentUser() user,
    @Body()
    dto: {
      quoteId: string;
      offeredFarePen: number;
      paymentMethod: string;
      notes?: string | null;
    },
  ) {
    return this.tripsService.create(user, dto);
  }

  @Get()
  @ApiOperation({
    summary: 'Listar viajes. El filtro cambia según el rol.',
  })
  list(
    @CurrentUser() user,
    @Query('status') status?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
    @Query('radiusKm') radiusKm?: string,
    @Query('q') q?: string,
    @Query('period') period?: string,
    @Query('sort') sort?: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    return this.tripsService.list(user, {
      status,
      from,
      to,
      lat: lat ? Number(lat) : undefined,
      lng: lng ? Number(lng) : undefined,
      radiusKm: radiusKm ? Number(radiusKm) : undefined,
      q,
      period,
      sort,
      cursor,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('active')
  @Roles(UserRole.PASSENGER, UserRole.DRIVER)
  @ApiOperation({ summary: 'Viaje no terminal de la sesión' })
  active(@CurrentUser() user) {
    return this.tripsService.active(user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle del viaje' })
  findOne(@Param('id') id: string, @CurrentUser() user) {
    return this.tripsService.findOne(id, user);
  }

  @Post(':id/accept')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Aceptar solicitud' })
  accept(@Param('id') id: string, @CurrentUser() user) {
    return this.tripsService.accept(id, user);
  }

  @Post(':id/reject')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Rechazar y seguir buscando otros pilotos' })
  reject(@Param('id') id: string, @CurrentUser() user) {
    return this.tripsService.reject(id, user);
  }

  @Post(':id/arrive')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Llegué al punto de recojo' })
  arrive(@Param('id') id: string, @CurrentUser() user) {
    return this.tripsService.arrive(id, user);
  }

  @Post(':id/start')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Iniciar viaje (recién aquí se mueve al destino)' })
  start(@Param('id') id: string, @CurrentUser() user) {
    return this.tripsService.start(id, user);
  }

  @Post(':id/complete')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Finalizar viaje' })
  complete(@Param('id') id: string, @CurrentUser() user) {
    return this.tripsService.complete(id, user);
  }

  @Post(':id/cancel')
  @Roles(UserRole.PASSENGER, UserRole.DRIVER)
  @ApiOperation({ summary: 'Cancelar viaje' })
  cancel(@Param('id') id: string, @CurrentUser() user, @Body() dto: { reason?: string }) {
    return this.tripsService.cancel(id, user, dto.reason);
  }

  @Get(':id/offers')
  @ApiOperation({ summary: 'Ofertas de negociación' })
  offers(@Param('id') id: string, @CurrentUser() user, @Query('status') status?: string) {
    return this.tripsService.offers(id, user, status);
  }

  @Post(':id/offers')
  @Roles(UserRole.PASSENGER, UserRole.DRIVER)
  @ApiOperation({ summary: 'Crear contraoferta (modelo inDrive)' })
  createOffer(
    @Param('id') id: string,
    @CurrentUser() user,
    @Body() dto: { farePen: number },
  ) {
    return this.tripsService.createOffer(id, user, dto.farePen);
  }

  @Post(':id/offers/:offerId/accept')
  @ApiOperation({ summary: 'Aceptar oferta de la contraparte' })
  acceptOffer(
    @Param('id') id: string,
    @Param('offerId') offerId: string,
    @CurrentUser() user,
  ) {
    return this.tripsService.acceptOffer(id, offerId, user);
  }

  @Get(':id/messages')
  @ApiOperation({ summary: 'Historial de chat del viaje' })
  messages(
    @Param('id') id: string,
    @CurrentUser() user,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    return this.tripsService.messages(id, user, cursor, limit ? Number(limit) : undefined);
  }

  @Post(':id/messages')
  @ApiOperation({ summary: 'Enviar mensaje de chat' })
  sendMessage(
    @Param('id') id: string,
    @CurrentUser() user,
    @Body() dto: { text: string },
  ) {
    return this.tripsService.sendMessage(id, user, dto.text);
  }

  @Post(':id/messages/:messageId/read')
  @ApiOperation({ summary: 'Marcar mensaje como leído' })
  readMessage(
    @Param('id') id: string,
    @Param('messageId') messageId: string,
    @CurrentUser() user,
  ) {
    return this.tripsService.readMessage(id, messageId, user);
  }

  @Post(':id/ratings')
  @Roles(UserRole.PASSENGER, UserRole.DRIVER)
  @ApiOperation({ summary: 'Calificar a la contraparte' })
  rate(
    @Param('id') id: string,
    @CurrentUser() user,
    @Body() dto: { stars: number; tags?: string[]; comment?: string },
  ) {
    return this.tripsService.rate(id, user, dto);
  }

  @Get(':id/payment')
  @ApiOperation({ summary: 'Estado del cobro' })
  payment(@Param('id') id: string, @CurrentUser() user) {
    return this.tripsService.payment(id, user);
  }

  @Post(':id/payment/confirm')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Confirmar efectivo recibido' })
  confirmPayment(@Param('id') id: string, @CurrentUser() user) {
    return this.tripsService.confirmPayment(id, user);
  }

  @Post(':id/sos')
  @ApiOperation({ summary: 'Disparar alerta SOS + info 105' })
  sos(@Param('id') id: string, @CurrentUser() user) {
    return this.tripsService.sos(id, user);
  }
}
