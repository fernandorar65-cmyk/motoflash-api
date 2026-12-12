import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { Roles } from '../common/auth/roles.decorator';
import { DriverStatus } from '../common/enums/driver-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { MemoryStore } from '../store/memory.store';
import { paginate } from '../common/http/pagination';
import { TripStatus } from '../common/enums/trip-status.enum';
import { DriversService } from './drivers.service';

@ApiBearerAuth()
@ApiTags('drivers')
@Controller('drivers')
export class DriversController {
  constructor(
    private readonly driversService: DriversService,
    private readonly store: MemoryStore,
  ) {}

  @Get()
  @Roles(UserRole.PASSENGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Pilotos cercanos o listado admin' })
  @ApiQuery({ name: 'lat', required: false, example: -12.12 })
  @ApiQuery({ name: 'lng', required: false, example: -77.03 })
  @ApiQuery({ name: 'radiusKm', required: false, example: 3 })
  @ApiQuery({ name: 'status', required: false, example: 'available' })
  list(
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
    @Query('radiusKm') radiusKm?: string,
    @Query('status') status?: string,
    @Query('limit') limit?: string,
  ) {
    return this.driversService.list(
      lat ? Number(lat) : undefined,
      lng ? Number(lng) : undefined,
      radiusKm ? Number(radiusKm) : undefined,
      status,
      limit ? Number(limit) : undefined,
    );
  }

  @Patch('me/availability')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Toggle Online del piloto' })
  availability(@CurrentUser() user, @Body() dto: { status: DriverStatus }) {
    return this.driversService.setAvailability(user, dto.status);
  }

  @Get('me/documents')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Documentos del piloto' })
  documents(@CurrentUser() user, @Query('status') status?: string) {
    return this.driversService.documents(user, status);
  }

  @Post('me/documents')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Subir documento (JSON MVP, multipart después)' })
  addDocument(@CurrentUser() user, @Body() dto: { type: string; fileName: string }) {
    return this.driversService.addDocument(user, dto);
  }

  @Patch('me/vehicle')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Actualizar placa, modelo, color, cc' })
  vehicle(
    @CurrentUser() user,
    @Body() dto: { plate?: string; model?: string; color?: string; cc?: number },
  ) {
    return this.driversService.updateVehicle(user, dto);
  }

  @Get('me/earnings')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Ganancias del piloto autenticado' })
  earnings(@CurrentUser() user, @Query('period') period?: string) {
    return this.driversService.earnings(user, period);
  }

  @Get('me/earnings/days')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Serie diaria de ganancias' })
  earningsDays(
    @CurrentUser() user,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.driversService.earningsDays(user, from, to);
  }

  @Get('me/trips')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Alias de viajes del piloto' })
  myTrips(
    @CurrentUser() user,
    @Query('status') status?: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    let trips = [...this.store.trips.values()].filter((trip) => trip.driverId === user.id);
    if (status) {
      const statuses = status.split(',') as TripStatus[];
      trips = trips.filter((trip) => statuses.includes(trip.status));
    }
    trips.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return paginate(trips, cursor, limit ? Number(limit) : undefined);
  }

  @Get(':id/reviews')
  @Roles(UserRole.PASSENGER)
  @ApiOperation({ summary: 'Reseñas de un piloto' })
  reviews(
    @Param('id') id: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    return this.driversService.reviews(id, cursor, limit ? Number(limit) : undefined);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ficha de piloto' })
  findOne(@Param('id') id: string, @CurrentUser() user) {
    return this.driversService.findOne(id, user);
  }
}
