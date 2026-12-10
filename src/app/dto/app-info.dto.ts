import { ApiProperty } from '@nestjs/swagger';

export class AppEndpointsDto {
  @ApiProperty({ example: '/users' })
  users: string;

  @ApiProperty({ example: '/motorcycles' })
  motorcycles: string;

  @ApiProperty({ example: '/rides' })
  rides: string;

  @ApiProperty({ example: '/rides/quote' })
  quote: string;

  @ApiProperty({ example: '/rides/pending' })
  pending: string;

  @ApiProperty({ example: '/places' })
  places: string;

  @ApiProperty({ example: '/drivers/nearby' })
  drivers: string;
}

export class AppInfoDto {
  @ApiProperty({ example: 'MotoFlash API' })
  name: string;

  @ApiProperty({ example: 'Viajes en moto punto a punto, estilo Uber' })
  description: string;

  @ApiProperty({ example: '/docs', description: 'Documentación Swagger UI' })
  docs: string;

  @ApiProperty({
    example: '/docs-json',
    description: 'Especificación OpenAPI JSON',
  })
  swaggerJson: string;

  @ApiProperty({ type: AppEndpointsDto })
  endpoints: AppEndpointsDto;
}
