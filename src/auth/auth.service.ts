import { HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiException } from '../common/http/api-exception';
import { hashPassword, verifyPassword } from '../common/crypto/password';
import { DriverStatus } from '../common/enums/driver-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { otpCode, prefixedId } from '../common/ids';
import { MemoryStore } from '../store/memory.store';
import { UserRecord } from '../store/types';
import { LoginDto, OtpRequestDto, OtpVerifyDto, RegisterDto } from './dto/auth.dto';

const ACCESS_EXPIRES_IN = 900;

@Injectable()
export class AuthService {
  constructor(
    private readonly store: MemoryStore,
    private readonly jwtService: JwtService,
  ) {}

  register(dto: RegisterDto) {
    const exists = [...this.store.users.values()].find(
      (user) => user.identifier === dto.identifier,
    );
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
    this.store.users.set(user.id, user);
    return this.issueTokens(user);
  }

  login(dto: LoginDto) {
    const user = this.findByIdentifier(dto.identifier);
    if (!user || !verifyPassword(dto.password, user.passwordHash)) {
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'INVALID_CREDENTIALS',
        'Identificador o contraseña incorrectos',
      );
    }
    return this.issueTokens(user);
  }

  refresh(refreshToken: string) {
    const session = this.store.refreshTokens.get(refreshToken);
    if (!session || session.expiresAt < new Date()) {
      this.store.refreshTokens.delete(refreshToken);
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'UNAUTHENTICATED',
        'Refresh token inválido o expirado',
      );
    }
    const user = this.store.users.get(session.userId);
    if (!user) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED', 'Sesión inválida');
    }
    this.store.refreshTokens.delete(refreshToken);
    return this.issueTokens(user);
  }

  logout(refreshToken?: string) {
    if (refreshToken) {
      this.store.refreshTokens.delete(refreshToken);
    }
    return { ok: true };
  }

  requestOtp(dto: OtpRequestDto) {
    const code = otpCode();
    this.store.otps.set(dto.identifier, {
      code,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });
    return {
      sent: true,
      ...(process.env.NODE_ENV === 'production' ? {} : { debugCode: code }),
    };
  }

  verifyOtp(dto: OtpVerifyDto) {
    const otp = this.store.otps.get(dto.identifier);
    if (!otp || otp.expiresAt < new Date() || otp.code !== dto.code) {
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'INVALID_OTP',
        'Código OTP inválido o expirado',
      );
    }
    this.store.otps.delete(dto.identifier);
    const user = this.findByIdentifier(dto.identifier);
    if (!user) {
      throw new ApiException(
        HttpStatus.NOT_FOUND,
        'NOT_FOUND',
        'No hay un usuario con ese identificador',
      );
    }
    return this.issueTokens(user);
  }

  private findByIdentifier(identifier: string) {
    return [...this.store.users.values()].find((user) => user.identifier === identifier);
  }

  private issueTokens(user: UserRecord) {
    const accessToken = this.jwtService.sign(
      { sub: user.id, role: user.role, name: user.name, type: 'access' },
      { expiresIn: '15m' },
    );
    const refreshToken = this.jwtService.sign(
      { sub: user.id, type: 'refresh' },
      { expiresIn: '7d' },
    );
    this.store.refreshTokens.set(refreshToken, {
      userId: user.id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    return {
      accessToken,
      refreshToken,
      expiresIn: ACCESS_EXPIRES_IN,
      user: { id: user.id, role: user.role, name: user.name },
    };
  }
}
