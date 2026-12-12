import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { Roles } from '../common/auth/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { UsersService } from './users.service';

@ApiBearerAuth()
@ApiTags('me')
@Controller('me')
export class MeController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'Perfil de la sesión' })
  getMe(@CurrentUser() user) {
    return this.usersService.getMe(user);
  }

  @Patch()
  @ApiOperation({ summary: 'Actualizar nombre, foto o teléfono' })
  patchMe(
    @CurrentUser() user,
    @Body() dto: { name?: string; phone?: string; photoUrl?: string; district?: string },
  ) {
    return this.usersService.patchMe(user, dto);
  }

  @Patch('password')
  @ApiOperation({ summary: 'Cambiar contraseña' })
  changePassword(
    @CurrentUser() user,
    @Body() dto: { currentPassword: string; newPassword: string },
  ) {
    return this.usersService.changePassword(user, dto.currentPassword, dto.newPassword);
  }

  @Get('stats')
  @Roles(UserRole.PASSENGER, UserRole.DRIVER)
  @ApiOperation({ summary: 'Rating, viajes y aceptación' })
  stats(@CurrentUser() user) {
    return this.usersService.stats(user);
  }

  @Post('device-tokens')
  @ApiOperation({ summary: 'Registrar token push Expo' })
  addDevice(@CurrentUser() user, @Body() dto: { token: string }) {
    return this.usersService.addDeviceToken(user, dto.token);
  }

  @Delete('device-tokens/:token')
  @ApiOperation({ summary: 'Baja de dispositivo' })
  removeDevice(@CurrentUser() user, @Param('token') token: string) {
    return this.usersService.removeDeviceToken(user, token);
  }

  @Get('payment-methods')
  @Roles(UserRole.PASSENGER)
  @ApiOperation({ summary: 'Métodos de pago del pasajero' })
  paymentMethods(@CurrentUser() user) {
    return this.usersService.listPaymentMethods(user);
  }

  @Post('payment-methods')
  @Roles(UserRole.PASSENGER)
  @ApiOperation({ summary: 'Agregar Yape o efectivo' })
  addPayment(@CurrentUser() user, @Body() dto: { type: 'CASH' | 'YAPE'; label?: string }) {
    return this.usersService.addPaymentMethod(user, dto.type, dto.label);
  }

  @Get('wallet')
  @Roles(UserRole.PASSENGER, UserRole.DRIVER)
  @ApiOperation({ summary: 'Saldo de billetera' })
  wallet(@CurrentUser() user) {
    return this.usersService.wallet(user);
  }

  @Get('wallet/ledger')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Movimientos de la billetera del piloto' })
  ledger(
    @CurrentUser() user,
    @Query('type') type?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    return this.usersService.ledger(user, type, from, to, cursor, limit ? Number(limit) : undefined);
  }

  @Get('favorites')
  @Roles(UserRole.PASSENGER)
  @ApiOperation({ summary: 'Lugares favoritos' })
  favorites(@CurrentUser() user) {
    return this.usersService.favorites(user);
  }

  @Post('favorites')
  @Roles(UserRole.PASSENGER)
  @ApiOperation({ summary: 'Guardar casa, trabajo o custom' })
  addFavorite(
    @CurrentUser() user,
    @Body()
    dto: {
      label: string;
      kind: 'home' | 'work' | 'custom';
      latitude: number;
      longitude: number;
      address: string;
    },
  ) {
    return this.usersService.addFavorite(user, dto);
  }

  @Delete('favorites/:id')
  @Roles(UserRole.PASSENGER)
  @ApiOperation({ summary: 'Quitar favorito' })
  removeFavorite(@CurrentUser() user, @Param('id') id: string) {
    return this.usersService.removeFavorite(user, id);
  }

  @Get('emergency-contacts')
  @ApiOperation({ summary: 'Contactos de emergencia' })
  emergency(@CurrentUser() user) {
    return this.usersService.emergencyContacts(user);
  }

  @Put('emergency-contacts')
  @ApiOperation({ summary: 'Reemplazar contactos de emergencia (máx. 3)' })
  setEmergency(
    @CurrentUser() user,
    @Body() dto: { contacts: { name: string; phone: string }[] },
  ) {
    return this.usersService.setEmergencyContacts(user, dto.contacts ?? []);
  }

  @Get('notifications')
  @ApiOperation({ summary: 'Notificaciones de la sesión' })
  notifications(
    @CurrentUser() user,
    @Query('unread') unread?: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    return this.usersService.notifications(
      user,
      unread === 'true',
      cursor,
      limit ? Number(limit) : undefined,
    );
  }

  @Post('notifications/read-all')
  @ApiOperation({ summary: 'Marcar todas como leídas' })
  readAll(@CurrentUser() user) {
    return this.usersService.readAllNotifications(user);
  }

  @Post('notifications/:id/read')
  @ApiOperation({ summary: 'Marcar una notificación como leída' })
  readOne(@CurrentUser() user, @Param('id') id: string) {
    return this.usersService.readNotification(user, id);
  }
}
