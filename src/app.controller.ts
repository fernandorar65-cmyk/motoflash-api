import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppInfoDto } from './app/dto/app-info.dto';
import { AppService } from './app.service';

@ApiTags('app')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({
    summary: 'Información de la API',
    description: 'Punto de entrada. Incluye el enlace a Swagger en /docs.',
  })
  @ApiOkResponse({ type: AppInfoDto })
  getHello() {
    return this.appService.getHello();
  }
}
