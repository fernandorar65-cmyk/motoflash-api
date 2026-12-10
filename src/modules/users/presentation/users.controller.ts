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
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import {
  CREATE_PASSENGER_EXAMPLE,
  CREATE_RIDER_EXAMPLE,
  ORIGIN_EXAMPLE,
} from '../../../common/presentation/examples';
import { UserRole } from '../domain/user-role';
import { UsersService } from '../application/users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateLocationDto } from './dto/update-location.dto';
import { UserResponseDto } from './dto/user-response.dto';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @ApiOperation({
    summary: 'Registrar pasajero o motociclista',
    description:
      'Crea un usuario. Usa PASSENGER para pedir viajes o RIDER para aceptarlos.',
  })
  @ApiBody({
    type: CreateUserDto,
    examples: {
      pasajero: { summary: 'Pasajero', value: CREATE_PASSENGER_EXAMPLE },
      motero: { summary: 'Motociclista', value: CREATE_RIDER_EXAMPLE },
    },
  })
  @ApiCreatedResponse({ type: UserResponseDto })
  @ApiBadRequestResponse({ description: 'Datos inválidos' })
  create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Get()
  @ApiOperation({
    summary: 'Listar usuarios',
    description:
      'Devuelve pasajeros y moteros. Filtra por role si lo envías. Incluye datos de demo.',
  })
  @ApiQuery({
    name: 'role',
    enum: UserRole,
    required: false,
    description: 'Filtrar por PASSENGER o RIDER',
  })
  @ApiOkResponse({ type: UserResponseDto, isArray: true })
  findAll(@Query('role') role?: UserRole) {
    return this.usersService.findAll(role);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un usuario' })
  @ApiParam({
    name: 'id',
    example: 'user-passenger-ana',
    description: 'ID del usuario. Demo: user-passenger-ana o user-rider-carlos',
  })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiNotFoundResponse({ description: 'Usuario no encontrado' })
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id/location')
  @ApiOperation({
    summary: 'Actualizar ubicación actual',
    description:
      'Los moteros deben actualizar su posición para recibir solicitudes cercanas.',
  })
  @ApiParam({ name: 'id', example: 'user-rider-carlos' })
  @ApiBody({
    type: UpdateLocationDto,
    examples: {
      bogota: { summary: 'Ubicación en Bogotá', value: ORIGIN_EXAMPLE },
    },
  })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiNotFoundResponse({ description: 'Usuario no encontrado' })
  @ApiBadRequestResponse({ description: 'Datos inválidos' })
  updateLocation(@Param('id') id: string, @Body() dto: UpdateLocationDto) {
    return this.usersService.updateLocation(id, dto);
  }
}
