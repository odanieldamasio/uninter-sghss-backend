import {
  ConflictException,
  ForbiddenException,
  NotFoundException
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../prisma/prisma.service';
import { PatientsService } from './patients.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn()
}));

describe('Serviço de Pacientes (PatientsService)', () => {
  let service: PatientsService;

  let prismaMock: {
    user: {
      findUnique: jest.Mock;
    };
    patient: {
      findUnique: jest.Mock;
      findMany: jest.Mock;
      update: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  let txMock: {
    user: {
      create: jest.Mock;
    };
    patient: {
      create: jest.Mock;
    };
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    txMock = {
      user: {
        create: jest.fn()
      },
      patient: {
        create: jest.fn()
      }
    };

    prismaMock = {
      user: {
        findUnique: jest.fn()
      },
      patient: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn()
      },
      $transaction: jest.fn(async (callback: (tx: typeof txMock) => unknown) => callback(txMock))
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PatientsService,
        { provide: PrismaService, useValue: prismaMock }
      ]
    }).compile();

    service = module.get<PatientsService>(PatientsService);
  });

  it('deve criar paciente com sucesso', async () => {
    const dto = {
      user: {
        name: 'Paciente Novo',
        email: 'novo@sghss.com',
        password: 'Senha@123'
      },
      cpf: '12345678900',
      birthDate: '1995-01-10T00:00:00.000Z',
      phone: '+55 11 99999-9999',
      address: 'Rua A, 10 - Sao Paulo'
    };

    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.patient.findUnique.mockResolvedValueOnce(null);
    (bcrypt.hash as unknown as jest.Mock).mockResolvedValue('senha-hash');

    txMock.user.create.mockResolvedValue({ id: 100 });
    txMock.patient.create.mockResolvedValue({
      id: 200,
      userId: 100,
      cpf: dto.cpf,
      user: {
        id: 100,
        email: dto.user.email,
        role: Role.PATIENT
      }
    });

    const resultado = await service.create(dto);

    expect(bcrypt.hash).toHaveBeenCalledWith('Senha@123', 10);
    expect(txMock.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          role: Role.PATIENT,
          password: 'senha-hash'
        })
      })
    );
    expect(txMock.patient.create).toHaveBeenCalled();
    expect(resultado.id).toBe(200);
  });

  it('deve atualizar paciente quando for o próprio dono', async () => {
    prismaMock.patient.findUnique.mockResolvedValue({
      id: 1,
      userId: 10,
      cpf: '12345678900'
    });
    prismaMock.patient.update.mockResolvedValue({
      id: 1,
      userId: 10,
      cpf: '12345678900',
      phone: '+55 11 98888-7777'
    });

    const resultado = await service.update(
      1,
      { phone: '+55 11 98888-7777' },
      {
        id: 10,
        email: 'paciente@sghss.com',
        role: Role.PATIENT
      }
    );

    expect(prismaMock.patient.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
        data: expect.objectContaining({ phone: '+55 11 98888-7777' })
      })
    );
    expect(resultado.phone).toBe('+55 11 98888-7777');
  });

  it('deve atualizar paciente quando o usuário for administrador', async () => {
    prismaMock.patient.findUnique.mockResolvedValue({
      id: 2,
      userId: 77,
      cpf: '12345678900'
    });
    prismaMock.patient.update.mockResolvedValue({
      id: 2,
      userId: 77,
      address: 'Rua Nova, 200'
    });

    const resultado = await service.update(
      2,
      { address: 'Rua Nova, 200' },
      {
        id: 1,
        email: 'admin@sghss.com',
        role: Role.ADMIN
      }
    );

    expect(prismaMock.patient.update).toHaveBeenCalled();
    expect(resultado.address).toBe('Rua Nova, 200');
  });

  it('deve negar acesso aos dados de outro paciente', async () => {
    prismaMock.patient.findUnique.mockResolvedValue({
      id: 50,
      userId: 999,
      cpf: '12345678900'
    });

    await expect(
      service.findById(50, {
        id: 10,
        email: 'paciente@sghss.com',
        role: Role.PATIENT
      })
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('deve lançar erro quando paciente não existir na atualização', async () => {
    prismaMock.patient.findUnique.mockResolvedValue(null);

    await expect(
      service.update(
        99,
        { phone: '+55 11 97777-6666' },
        { id: 1, email: 'admin@sghss.com', role: Role.ADMIN }
      )
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deve lançar erro de conflito quando CPF já estiver em uso na atualização', async () => {
    prismaMock.patient.findUnique
      .mockResolvedValueOnce({ id: 1, userId: 10, cpf: '11111111111' })
      .mockResolvedValueOnce({ id: 2, userId: 20, cpf: '22222222222' });

    await expect(
      service.update(
        1,
        { cpf: '22222222222' },
        { id: 1, email: 'admin@sghss.com', role: Role.ADMIN }
      )
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
