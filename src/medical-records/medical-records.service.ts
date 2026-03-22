import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';

import { publicUserSelect } from '../common/constants/selects';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMedicalRecordDto } from './dto/create-medical-record.dto';

@Injectable()
export class MedicalRecordsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateMedicalRecordDto, currentUser: AuthenticatedUser) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: dto.appointmentId },
      include: {
        doctor: true,
        patient: true,
        medicalRecord: true
      }
    });

    if (!appointment) {
      throw new NotFoundException('Appointment not found.');
    }

    if (appointment.medicalRecord) {
      throw new ConflictException('A medical record already exists for this appointment.');
    }

    if (currentUser.role === Role.DOCTOR && appointment.doctor.userId !== currentUser.id) {
      throw new ForbiddenException('Doctors can only create records for their own appointments.');
    }

    return this.prisma.medicalRecord.create({
      data: {
        appointmentId: dto.appointmentId,
        diagnosis: dto.diagnosis,
        prescription: dto.prescription,
        notes: dto.notes
      },
      include: {
        appointment: {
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
            }
          }
        }
      }
    });
  }

  async findByPatientId(patientId: number, currentUser: AuthenticatedUser) {
    const patient = await this.prisma.patient.findUnique({
      where: { id: patientId }
    });

    if (!patient) {
      throw new NotFoundException('Patient not found.');
    }

    if (currentUser.role === Role.PATIENT && patient.userId !== currentUser.id) {
      throw new ForbiddenException('Patients can only view their own records.');
    }

    const where: Prisma.MedicalRecordWhereInput = {
      appointment: {
        patientId
      }
    };

    if (currentUser.role === Role.DOCTOR) {
      const doctor = await this.prisma.doctor.findUnique({
        where: { userId: currentUser.id }
      });

      if (!doctor) {
        throw new ForbiddenException('Current user does not have a doctor profile.');
      }

      where.appointment = {
        patientId,
        doctorId: doctor.id
      };
    }

    return this.prisma.medicalRecord.findMany({
      where,
      include: {
        appointment: {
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
            }
          }
        }
      },
      orderBy: {
        id: 'desc'
      }
    });
  }
}
