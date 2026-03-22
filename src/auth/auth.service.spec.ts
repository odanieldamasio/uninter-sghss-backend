import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn()
}));

describe('Serviço de Autenticação (AuthService)', () => {
  let service: AuthService;

  let prismaMock: {
    user: {
      findUnique: jest.Mock;
      create: jest.Mock;
    };
  };

  let jwtServiceMock: {
    signAsync: jest.Mock;
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaMock = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn()
      }
    };

    jwtServiceMock = {
      signAsync: jest.fn()
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: JwtService, useValue: jwtServiceMock }
      ]
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('deve registrar um novo paciente com hash de senha', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    (bcrypt.hash as unknown as jest.Mock).mockResolvedValue('senha-hash');
    prismaMock.user.create.mockResolvedValue({
      id: 1,
      name: 'Paciente Teste',
      email: 'paciente@sghss.com',
      role: Role.PATIENT,
      createdAt: new Date('2026-03-19T00:00:00.000Z')
    });
    jwtServiceMock.signAsync.mockResolvedValue('token-jwt');

    const resultado = await service.register({
      name: 'Paciente Teste',
      email: 'paciente@sghss.com',
      password: 'SenhaForte@123'
    });

    expect(bcrypt.hash).toHaveBeenCalledWith('SenhaForte@123', 10);
    expect(prismaMock.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          role: Role.PATIENT,
          password: 'senha-hash'
        })
      })
    );
    expect(jwtServiceMock.signAsync).toHaveBeenCalled();
    expect(resultado).toEqual(
      expect.objectContaining({
        access_token: 'token-jwt',
        user: expect.objectContaining({
          email: 'paciente@sghss.com'
        })
      })
    );
  });

  it('deve fazer login com credenciais válidas', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 2,
      name: 'Doutor Teste',
      email: 'doctor@sghss.com',
      password: 'senha-hash-existente',
      role: Role.DOCTOR,
      createdAt: new Date('2026-03-19T00:00:00.000Z')
    });
    (bcrypt.compare as unknown as jest.Mock).mockResolvedValue(true);
    jwtServiceMock.signAsync.mockResolvedValue('token-login');

    const resultado = await service.login({
      email: 'doctor@sghss.com',
      password: 'SenhaForte@123'
    });

    expect(bcrypt.compare).toHaveBeenCalledWith('SenhaForte@123', 'senha-hash-existente');
    expect(jwtServiceMock.signAsync).toHaveBeenCalled();
    expect(resultado.access_token).toBe('token-login');
    expect(resultado.user.role).toBe(Role.DOCTOR);
  });

  it('deve lançar erro ao tentar login com senha inválida', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 3,
      name: 'Paciente',
      email: 'paciente@sghss.com',
      password: 'senha-hash-existente',
      role: Role.PATIENT,
      createdAt: new Date('2026-03-19T00:00:00.000Z')
    });
    (bcrypt.compare as unknown as jest.Mock).mockResolvedValue(false);

    await expect(
      service.login({
        email: 'paciente@sghss.com',
        password: 'SenhaErrada@123'
      })
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
