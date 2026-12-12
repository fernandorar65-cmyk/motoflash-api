import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { UserRole } from '../../common/enums/user-role.enum';

export class RegisterDto {
  @ApiProperty({ example: 'Lucía Ramos' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: '+51944445555', description: 'Email o teléfono' })
  @IsString()
  @IsNotEmpty()
  identifier: string;

  @ApiProperty({ example: 'demo1234' })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty({ enum: [UserRole.PASSENGER, UserRole.DRIVER], example: UserRole.PASSENGER })
  @IsEnum(UserRole)
  role: UserRole.PASSENGER | UserRole.DRIVER;
}

export class LoginDto {
  @ApiProperty({ example: '+51987654321' })
  @IsString()
  @IsNotEmpty()
  identifier: string;

  @ApiProperty({ example: 'demo1234' })
  @IsString()
  @IsNotEmpty()
  password: string;
}

export class RefreshDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiJ9...' })
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
}

export class LogoutDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  refreshToken?: string;
}

export class OtpRequestDto {
  @ApiProperty({ example: '+51987654321' })
  @IsString()
  @IsNotEmpty()
  identifier: string;
}

export class OtpVerifyDto {
  @ApiProperty({ example: '+51987654321' })
  @IsString()
  @IsNotEmpty()
  identifier: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @MinLength(4)
  code: string;
}
