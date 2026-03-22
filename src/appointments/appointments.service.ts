import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { AppointmentStatus, Prisma, Role } from '@prisma/client';

import { publicUserSelect } from '../common/constants/selects';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';

@Injectable()
export class AppointmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateAppointmentDto, currentUser: AuthenticatedUser) {
    const date = new Date(dto.date);

    const [patient, doctor] = await Promise.all([
      this.prisma.patient.findUnique({ where: { id: dto.patientId } }),
      this.prisma.doctor.findUnique({ where: { id: dto.doctorId } })
    ]);

    if (!patient) {
      throw new NotFoundException('Patient not found.');
    }

    if (!doctor) {
      throw new NotFoundException('Doctor not found.');
    }

    this.assertOwnership(currentUser, patient.userId, doctor.userId);

    const existingAppointment = await this.prisma.appointment.findFirst({
      where: {
        doctorId: dto.doctorId,
        date,
        status: { not: AppointmentStatus.CANCELED }
      }
    });

    if (existingAppointment) {
      throw new ConflictException('Doctor already has an appointment at this datetime.');
    }

    return this.prisma.appointment.create({
      data: {
        patientId: dto.patientId,
        doctorId: dto.doctorId,
        date,
        status: AppointmentStatus.SCHEDULED,
        type: dto.type
      },
      include: {
        patient: {
          include: {
            user: {
              select: publicUserSelect
            }
          }
        },
        doctor: {
          include: {
            user: {
              select: publicUserSelect
            }
          }
        },
        medicalRecord: true
      }
    });
  }

  async findAll(currentUser: AuthenticatedUser) {
    if (currentUser.role === Role.ADMIN) {
      return this.findByWhere({});
    }

    if (currentUser.role === Role.DOCTOR) {
      const doctor = await this.prisma.doctor.findUnique({
        where: { userId: currentUser.id }
      });

      if (!doctor) {
        throw new ForbiddenException('Current user does not have a doctor profile.');
      }

      return this.findByWhere({ doctorId: doctor.id });
    }

    const patient = await this.prisma.patient.findUnique({
      where: { userId: currentUser.id }
    });

    if (!patient) {
      throw new ForbiddenException('Current user does not have a patient profile.');
    }

    return this.findByWhere({ patientId: patient.id });
  }

  async cancel(id: number, currentUser: AuthenticatedUser) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id },
      include: {
        patient: true,
        doctor: true,
        medicalRecord: true
      }
    });

    if (!appointment) {
      throw new NotFoundException('Appointment not found.');
    }

    this.assertOwnership(currentUser, appointment.patient.userId, appointment.doctor.userId);

    if (appointment.status === AppointmentStatus.CANCELED) {
      return appointment;
    }

    return this.prisma.appointment.update({
      where: { id },
      data: {
        status: AppointmentStatus.CANCELED
      },
      include: {
        patient: {
          include: {
            user: {
              select: publicUserSelect
            }
          }
        },
        doctor: {
          include: {
            user: {
              select: publicUserSelect
            }
          }
        },
        medicalRecord: true
      }
    });
  }

  private assertOwnership(
    currentUser: AuthenticatedUser,
    patientUserId: number,
    doctorUserId: number
  ) {
    if (currentUser.role === Role.ADMIN) {
      return;
    }

    if (currentUser.role === Role.PATIENT && currentUser.id !== patientUserId) {
      throw new ForbiddenException('Patients can only manage their own appointments.');
    }

    if (currentUser.role === Role.DOCTOR && currentUser.id !== doctorUserId) {
      throw new ForbiddenException('Doctors can only manage their own appointments.');
    }
  }

  private findByWhere(where: Prisma.AppointmentWhereInput) {
    return this.prisma.appointment.findMany({
      where,
      include: {
        patient: {
          include: {
            user: {
              select: publicUserSelect
            }
          }
        },
        doctor: {
          include: {
            user: {
              select: publicUserSelect
            }
          }
        },
        medicalRecord: true
      },
      orderBy: {
        date: 'desc'
      }
    });
  }
}
