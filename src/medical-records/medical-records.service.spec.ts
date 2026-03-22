import {
  ConflictException,
  ForbiddenException
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { MedicalRecordsService } from './medical-records.service';

describe('Serviço de Prontuários (MedicalRecordsService)', () => {
  let service: MedicalRecordsService;

  let prismaMock: {
    appointment: {
      findUnique: jest.Mock;
    };
    medicalRecord: {
      create: jest.Mock;
      findMany: jest.Mock;
    };
    patient: {
      findUnique: jest.Mock;
    };
    doctor: {
      findUnique: jest.Mock;
    };
  };

  beforeEach(async () => {
    prismaMock = {
      appointment: {
        findUnique: jest.fn()
      },
      medicalRecord: {
        create: jest.fn(),
        findMany: jest.fn()
      },
      patient: {
        findUnique: jest.fn()
      },
      doctor: {
        findUnique: jest.fn()
      }
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [MedicalRecordsService, { provide: PrismaService, useValue: prismaMock }]
    }).compile();

    service = module.get<MedicalRecordsService>(MedicalRecordsService);
  });

  it('deve criar prontuário para uma consulta', async () => {
    prismaMock.appointment.findUnique.mockResolvedValue({
      id: 1,
      doctor: { userId: 500 },
      patient: { userId: 600 },
      medicalRecord: null
    });
    prismaMock.medicalRecord.create.mockResolvedValue({
      id: 100,
      appointmentId: 1,
      diagnosis: 'Sinusite'
    });

    const resultado = await service.create(
      {
        appointmentId: 1,
        diagnosis: 'Sinusite',
        prescription: 'Amoxicilina',
        notes: 'Retorno em 7 dias'
      },
      { id: 1, email: 'admin@sghss.com', role: Role.ADMIN }
    );

    expect(prismaMock.medicalRecord.create).toHaveBeenCalled();
    expect(resultado.id).toBe(100);
  });

  it('deve impedir prontuário duplicado para a mesma consulta', async () => {
    prismaMock.appointment.findUnique.mockResolvedValue({
      id: 1,
      doctor: { userId: 500 },
      patient: { userId: 600 },
      medicalRecord: { id: 777 }
    });

    await expect(
      service.create(
        {
          appointmentId: 1,
          diagnosis: 'Sinusite',
          prescription: 'Amoxicilina',
          notes: 'Observações'
        },
        { id: 1, email: 'admin@sghss.com', role: Role.ADMIN }
      )
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('deve permitir que médico acesse prontuários dos próprios pacientes', async () => {
    prismaMock.patient.findUnique.mockResolvedValue({ id: 80, userId: 600 });
    prismaMock.doctor.findUnique.mockResolvedValue({ id: 90, userId: 500 });
    prismaMock.medicalRecord.findMany.mockResolvedValue([{ id: 1 }, { id: 2 }]);

    const resultado = await service.findByPatientId(80, {
      id: 500,
      email: 'doctor@sghss.com',
      role: Role.DOCTOR
    });

    expect(prismaMock.medicalRecord.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          appointment: expect.objectContaining({
            patientId: 80,
            doctorId: 90
          })
        })
      })
    );
    expect(resultado).toHaveLength(2);
  });

  it('deve permitir que paciente acesse apenas os próprios prontuários', async () => {
    prismaMock.patient.findUnique.mockResolvedValue({ id: 70, userId: 300 });
    prismaMock.medicalRecord.findMany.mockResolvedValue([{ id: 10 }]);

    const resultado = await service.findByPatientId(70, {
      id: 300,
      email: 'paciente@sghss.com',
      role: Role.PATIENT
    });

    expect(prismaMock.medicalRecord.findMany).toHaveBeenCalled();
    expect(resultado).toHaveLength(1);

    prismaMock.patient.findUnique.mockResolvedValue({ id: 70, userId: 300 });

    await expect(
      service.findByPatientId(70, {
        id: 999,
        email: 'outro@sghss.com',
        role: Role.PATIENT
      })
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
