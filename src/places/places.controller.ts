import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { Roles } from '../common/auth/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { PlacesService } from './places.service';

@ApiBearerAuth()
@ApiTags('places')
@Controller('places')
export class PlacesController {
  constructor(private readonly placesService: PlacesService) {}

  @Get()
  @Roles(UserRole.PASSENGER, UserRole.DRIVER)
  @ApiOperation({ summary: 'Buscar lugares' })
  @ApiQuery({ name: 'q', required: false, example: 'kennedy' })
  @ApiQuery({ name: 'lat', required: false, example: -12.12 })
  @ApiQuery({ name: 'lng', required: false, example: -77.03 })
  @ApiQuery({ name: 'category', required: false, example: 'leisure' })
  @ApiQuery({ name: 'limit', required: false })
  search(
    @Query('q') q?: string,
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
    @Query('category') category?: string,
    @Query('limit') limit?: string,
  ) {
    return this.placesService.search(
      q,
      lat ? Number(lat) : undefined,
      lng ? Number(lng) : undefined,
      category,
      limit ? Number(limit) : undefined,
    );
  }

  @Get('recent')
  @Roles(UserRole.PASSENGER)
  @ApiOperation({ summary: 'Lugares recientes del pasajero' })
  recent(@CurrentUser() user, @Query('limit') limit?: string) {
    return this.placesService.recent(user, limit ? Number(limit) : undefined);
  }

  @Get(':id')
  @Roles(UserRole.PASSENGER, UserRole.DRIVER)
  @ApiOperation({ summary: 'Detalle de un lugar' })
  findOne(@Param('id') id: string) {
    return this.placesService.findOne(id);
  }
}
