import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../prisma/prisma.service';
import { DoctorsService } from './doctors.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn()
}));

describe('Serviço de Médicos (DoctorsService)', () => {
  let service: DoctorsService;

  let prismaMock: {
    user: {
      findUnique: jest.Mock;
    };
    doctor: {
      findUnique: jest.Mock;
      findMany: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  let txMock: {
    user: {
      create: jest.Mock;
    };
    doctor: {
      create: jest.Mock;
    };
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    txMock = {
      user: {
        create: jest.fn()
      },
      doctor: {
        create: jest.fn()
      }
    };

    prismaMock = {
      user: {
        findUnique: jest.fn()
      },
      doctor: {
        findUnique: jest.fn(),
        findMany: jest.fn()
      },
      $transaction: jest.fn(async (callback: (tx: typeof txMock) => unknown) => callback(txMock))
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [DoctorsService, { provide: PrismaService, useValue: prismaMock }]
    }).compile();

    service = module.get<DoctorsService>(DoctorsService);
  });

  it('deve criar médico com sucesso', async () => {
    const dto = {
      user: {
        name: 'Dr. House',
        email: 'house@sghss.com',
        password: 'Senha@123'
      },
      crm: 'CRM-SP-12345',
      specialty: 'Diagnóstico'
    };

    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.doctor.findUnique.mockResolvedValueOnce(null);
    (bcrypt.hash as unknown as jest.Mock).mockResolvedValue('senha-hash');

    txMock.user.create.mockResolvedValue({ id: 11 });
    txMock.doctor.create.mockResolvedValue({
      id: 21,
      userId: 11,
      crm: dto.crm,
      specialty: dto.specialty,
      user: {
        id: 11,
        email: dto.user.email,
        role: Role.DOCTOR
      }
    });

    const resultado = await service.create(dto);

    expect(bcrypt.hash).toHaveBeenCalledWith('Senha@123', 10);
    expect(txMock.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          role: Role.DOCTOR,
          password: 'senha-hash'
        })
      })
    );
    expect(txMock.doctor.create).toHaveBeenCalled();
    expect(resultado.id).toBe(21);
  });

  it('deve retornar lista de médicos', async () => {
    const admin = {
      id: 1,
      email: 'admin@sghss.com',
      role: Role.ADMIN
    };

    prismaMock.doctor.findMany.mockResolvedValue([
      { id: 1, crm: 'CRM-1' },
      { id: 2, crm: 'CRM-2' }
    ]);

    const resultado = await service.findAll(admin);

    expect(prismaMock.doctor.findMany).toHaveBeenCalled();
    expect(resultado).toHaveLength(2);
  });

  it('deve lançar erro quando email já estiver cadastrado na criação', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 1 });
    prismaMock.doctor.findUnique.mockResolvedValue(null);

    await expect(
      service.create({
        user: {
          name: 'Dr. Repetido',
          email: 'repetido@sghss.com',
          password: 'Senha@123'
        },
        crm: 'CRM-NEW',
        specialty: 'Clínico'
      })
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
