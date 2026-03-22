import {
  ConflictException,
  ForbiddenException
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppointmentStatus, AppointmentType, Role } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { AppointmentsService } from './appointments.service';

describe('Serviço de Agendamentos (AppointmentsService)', () => {
  let service: AppointmentsService;

  let prismaMock: {
    patient: {
      findUnique: jest.Mock;
    };
    doctor: {
      findUnique: jest.Mock;
    };
    appointment: {
      findFirst: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(async () => {
    prismaMock = {
      patient: {
        findUnique: jest.fn()
      },
      doctor: {
        findUnique: jest.fn()
      },
      appointment: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn()
      }
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AppointmentsService,
        { provide: PrismaService, useValue: prismaMock }
      ]
    }).compile();

    service = module.get<AppointmentsService>(AppointmentsService);
  });

  it('deve criar agendamento com sucesso', async () => {
    prismaMock.patient.findUnique.mockResolvedValue({ id: 1, userId: 100 });
    prismaMock.doctor.findUnique.mockResolvedValue({ id: 2, userId: 200 });
    prismaMock.appointment.findFirst.mockResolvedValue(null);
    prismaMock.appointment.create.mockResolvedValue({
      id: 10,
      patientId: 1,
      doctorId: 2,
      status: AppointmentStatus.SCHEDULED,
      type: AppointmentType.PRESENTIAL
    });

    const resultado = await service.create(
      {
        patientId: 1,
        doctorId: 2,
        date: '2026-03-20T13:00:00.000Z',
        type: AppointmentType.PRESENTIAL
      },
      { id: 1, email: 'admin@sghss.com', role: Role.ADMIN }
    );

    expect(prismaMock.appointment.create).toHaveBeenCalled();
    expect(resultado.id).toBe(10);
  });

  it('deve impedir conflito de agendamento para mesmo médico e horário', async () => {
    prismaMock.patient.findUnique.mockResolvedValue({ id: 1, userId: 100 });
    prismaMock.doctor.findUnique.mockResolvedValue({ id: 2, userId: 200 });
    prismaMock.appointment.findFirst.mockResolvedValue({ id: 99 });

    await expect(
      service.create(
        {
          patientId: 1,
          doctorId: 2,
          date: '2026-03-20T13:00:00.000Z',
          type: AppointmentType.ONLINE
        },
        { id: 1, email: 'admin@sghss.com', role: Role.ADMIN }
      )
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('deve permitir que paciente cancele o próprio agendamento', async () => {
    prismaMock.appointment.findUnique.mockResolvedValue({
      id: 50,
      status: AppointmentStatus.SCHEDULED,
      patient: { userId: 300 },
      doctor: { userId: 400 },
      medicalRecord: null
    });
    prismaMock.appointment.update.mockResolvedValue({
      id: 50,
      status: AppointmentStatus.CANCELED
    });

    const resultado = await service.cancel(50, {
      id: 300,
      email: 'paciente@sghss.com',
      role: Role.PATIENT
    });

    expect(prismaMock.appointment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 50 },
        data: { status: AppointmentStatus.CANCELED }
      })
    );
    expect(resultado.status).toBe(AppointmentStatus.CANCELED);
  });

  it('deve negar cancelamento quando usuário não for dono nem admin', async () => {
    prismaMock.appointment.findUnique.mockResolvedValue({
      id: 51,
      status: AppointmentStatus.SCHEDULED,
      patient: { userId: 300 },
      doctor: { userId: 400 },
      medicalRecord: null
    });

    await expect(
      service.cancel(51, {
        id: 999,
        email: 'paciente@sghss.com',
        role: Role.PATIENT
      })
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
