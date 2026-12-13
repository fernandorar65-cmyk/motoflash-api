import { HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiException } from '../common/http/api-exception';
import { hashPassword, verifyPassword } from '../common/crypto/password';
import { DriverStatus } from '../common/enums/driver-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { otpCode, prefixedId } from '../common/ids';
import { AppStoreService } from '../store/app-store.service';
import { UserRecord } from '../store/types';
import { LoginDto, OtpRequestDto, OtpVerifyDto, RegisterDto } from './dto/auth.dto';

const ACCESS_EXPIRES_IN = 900;

@Injectable()
export class AuthService {
  constructor(
    private readonly store: AppStoreService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const exists = await this.store.findUserByIdentifier(dto.identifier);
    if (exists) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'USER_EXISTS',
        'Ya existe una cuenta con ese identificador',
      );
    }

    const user: UserRecord = {
      id: prefixedId('usr'),
      name: dto.name,
      identifier: dto.identifier,
      phone: dto.identifier.startsWith('+') ? dto.identifier : undefined,
      email: dto.identifier.includes('@') ? dto.identifier : undefined,
      passwordHash: hashPassword(dto.password),
      role: dto.role,
      rating: 5,
      tripsCount: 0,
      driverStatus: dto.role === UserRole.DRIVER ? DriverStatus.OFFLINE : undefined,
      createdAt: new Date(),
    };
    await this.store.saveUser(user);
    return this.issueTokens(user);
  }

  async login(dto: LoginDto) {
    const user = await this.store.findUserByIdentifier(dto.identifier);
    if (!user || !verifyPassword(dto.password, user.passwordHash)) {
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'INVALID_CREDENTIALS',
        'Identificador o contraseña incorrectos',
      );
    }
    return this.issueTokens(user);
  }

  async refresh(refreshToken: string) {
    const session = await this.store.getRefreshToken(refreshToken);
    if (!session || session.expiresAt < new Date()) {
      await this.store.deleteRefreshToken(refreshToken);
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'UNAUTHENTICATED',
        'Refresh token inválido o expirado',
      );
    }
    const user = await this.store.findUserById(session.userId);
    if (!user) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED', 'Sesión inválida');
    }
    await this.store.deleteRefreshToken(refreshToken);
    return this.issueTokens(user);
  }

  async logout(refreshToken?: string) {
    if (refreshToken) {
      await this.store.deleteRefreshToken(refreshToken);
    }
    return { ok: true };
  }

  async requestOtp(dto: OtpRequestDto) {
    const code = otpCode();
    await this.store.saveOtp(
      dto.identifier,
      code,
      new Date(Date.now() + 5 * 60 * 1000),
    );
    return {
      sent: true,
      ...(process.env.NODE_ENV === 'production' ? {} : { debugCode: code }),
    };
  }

  async verifyOtp(dto: OtpVerifyDto) {
    const otp = await this.store.getOtp(dto.identifier);
    if (!otp || otp.expiresAt < new Date() || otp.code !== dto.code) {
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'INVALID_OTP',
        'Código OTP inválido o expirado',
      );
    }
    await this.store.deleteOtp(dto.identifier);
    const user = await this.store.findUserByIdentifier(dto.identifier);
    if (!user) {
      throw new ApiException(
        HttpStatus.NOT_FOUND,
        'NOT_FOUND',
        'No hay un usuario con ese identificador',
      );
    }
    return this.issueTokens(user);
  }

  private async issueTokens(user: UserRecord) {
    const accessToken = this.jwtService.sign(
      { sub: user.id, role: user.role, name: user.name, type: 'access' },
      { expiresIn: '15m' },
    );
    const refreshToken = this.jwtService.sign(
      { sub: user.id, type: 'refresh' },
      { expiresIn: '7d' },
    );
    await this.store.saveRefreshToken(
      refreshToken,
      user.id,
      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    );
    return {
      accessToken,
      refreshToken,
      expiresIn: ACCESS_EXPIRES_IN,
      user: { id: user.id, role: user.role, name: user.name },
    };
  }
}