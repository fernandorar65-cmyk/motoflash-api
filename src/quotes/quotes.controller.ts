import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { Roles } from '../common/auth/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { QuotesService } from './quotes.service';

@ApiBearerAuth()
@ApiTags('quotes')
@Controller('quotes')
export class QuotesController {
  constructor(private readonly quotesService: QuotesService) {}

  @Post()
  @Roles(UserRole.PASSENGER)
  @ApiOperation({
    summary: 'Cotizar un viaje. La tarifa la define el servidor.',
  })
  @ApiBody({
    schema: {
      example: {
        origin: { latitude: -12.1217, longitude: -77.0306, placeId: 'plc_kennedy' },
        destination: { latitude: -12.0858, longitude: -76.9772, placeId: 'plc_jockey' },
        service: 'STANDARD',
      },
    },
  })
  create(
    @CurrentUser() user,
    @Body()
    dto: {
      origin: { latitude: number; longitude: number; placeId?: string };
      destination: { latitude: number; longitude: number; placeId?: string };
      service?: string;
    },
  ) {
    return this.quotesService.create(user, dto);
  }
}
