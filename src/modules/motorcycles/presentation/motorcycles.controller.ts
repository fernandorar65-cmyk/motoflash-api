import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { CREATE_MOTORCYCLE_EXAMPLE } from '../../../common/presentation/examples';
import { MotorcyclesService } from '../application/motorcycles.service';
import { CreateMotorcycleDto } from './dto/create-motorcycle.dto';
import { MotorcycleResponseDto } from './dto/motorcycle-response.dto';

@ApiTags('motorcycles')
@Controller('motorcycles')
export class MotorcyclesController {
  constructor(private readonly motorcyclesService: MotorcyclesService) {}

  @Post()
  @ApiOperation({
    summary: 'Registrar la moto de un conductor',
    description: 'Solo un usuario con rol RIDER puede registrar una moto.',
  })
  @ApiBody({
    type: CreateMotorcycleDto,
    examples: {
      honda: { summary: 'Honda CB 190', value: CREATE_MOTORCYCLE_EXAMPLE },
    },
  })
  @ApiCreatedResponse({ type: MotorcycleResponseDto })
  @ApiBadRequestResponse({
    description: 'El riderId no existe o no es un motociclista',
  })
  create(@Body() dto: CreateMotorcycleDto) {
    return this.motorcyclesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar motos' })
  @ApiOkResponse({ type: MotorcycleResponseDto, isArray: true })
  findAll() {
    return this.motorcyclesService.findAll();
  }

  @Get('rider/:riderId')
  @ApiOperation({ summary: 'Obtener la moto de un conductor' })
  @ApiParam({ name: 'riderId', example: 'user-rider-carlos' })
  @ApiOkResponse({ type: MotorcycleResponseDto })
  @ApiBadRequestResponse({
    description: 'El motociclista no tiene una moto registrada',
  })
  findByRider(@Param('riderId') riderId: string) {
    return this.motorcyclesService.getByRider(riderId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una moto' })
  @ApiParam({ name: 'id', example: 'moto-carlos-1' })
  @ApiOkResponse({ type: MotorcycleResponseDto })
  @ApiNotFoundResponse({ description: 'Moto no encontrada' })
  findOne(@Param('id') id: string) {
    return this.motorcyclesService.findOne(id);
  }
}
