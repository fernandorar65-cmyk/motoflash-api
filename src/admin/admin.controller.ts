import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/auth/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { AdminService } from './admin.service';

@ApiBearerAuth()
@ApiTags('admin')
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('metrics')
  @ApiOperation({ summary: 'Resumen: viajes, ingresos, moteros, pasajeros' })
  metrics(@Query('period') period?: string) {
    return this.adminService.metrics(period);
  }

  @Get('metrics/series')
  @ApiOperation({ summary: 'Serie para gráfico' })
  series(
    @Query('metric') metric?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.adminService.series(metric, from, to);
  }

  @Get('trips')
  @ApiOperation({ summary: 'Viajes recientes (panel admin)' })
  trips(
    @Query('status') status?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('q') q?: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.trips({
      status,
      from,
      to,
      q,
      cursor,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('drivers')
  @ApiOperation({ summary: 'Listado de moteros' })
  drivers(
    @Query('status') status?: string,
    @Query('q') q?: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.drivers(status, q, cursor, limit ? Number(limit) : undefined);
  }

  @Get('drivers/:id')
  @ApiOperation({ summary: 'Ficha de motero' })
  driver(@Param('id') id: string) {
    return this.adminService.driver(id);
  }

  @Get('earnings')
  @ApiOperation({ summary: 'Comisión vs pagos a moteros' })
  earnings(@Query('period') period?: string) {
    return this.adminService.earnings(period);
  }

  @Get('earnings/leaders')
  @ApiOperation({ summary: 'Top moteros' })
  leaders(@Query('period') period?: string, @Query('limit') limit?: string) {
    return this.adminService.leaders(period, limit ? Number(limit) : undefined);
  }

  @Get('reports')
  @ApiOperation({ summary: 'Reportes agregados' })
  reports(@Query('type') type?: string) {
    return this.adminService.reports(type);
  }

  @Post('reports/exports')
  @ApiOperation({ summary: 'Exportar reporte (job MVP síncrono)' })
  export(@Body() dto: { type: string; format?: string }) {
    return this.adminService.exportReport(dto.type, dto.format);
  }

  @Get('reports/exports/:id')
  @ApiOperation({ summary: 'Estado / URL del export' })
  exportStatus(@Param('id') id: string) {
    return { id, status: 'ready', url: null };
  }

  @Get('settings')
  @ApiOperation({ summary: 'Comisión y ciudad' })
  settings() {
    return this.adminService.getSettings();
  }

  @Patch('settings')
  @ApiOperation({ summary: 'Ajustar comisión o ciudad' })
  patchSettings(@Body() dto: { commissionPercent?: number; city?: string }) {
    return this.adminService.patchSettings(dto);
  }
}
