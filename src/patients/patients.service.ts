import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

import { publicUserSelect } from '../common/constants/selects';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';

@Injectable()
export class PatientsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePatientDto) {
    const [existingEmail, existingCpf] = await Promise.all([
      this.prisma.user.findUnique({ where: { email: dto.user.email } }),
      this.prisma.patient.findUnique({ where: { cpf: dto.cpf } })
    ]);

    if (existingEmail) {
      throw new ConflictException('Email already registered.');
    }

    if (existingCpf) {
      throw new ConflictException('CPF already registered.');
    }

    return this.prisma.$transaction(async (tx) => {
      const hashedPassword = await bcrypt.hash(dto.user.password, 10);

      const user = await tx.user.create({
        data: {
          name: dto.user.name,
          email: dto.user.email,
          password: hashedPassword,
          role: Role.PATIENT
        }
      });

      return tx.patient.create({
        data: {
          userId: user.id,
          cpf: dto.cpf,
          birthDate: new Date(dto.birthDate),
          phone: dto.phone,
          address: dto.address
        },
        include: {
          user: {
            select: publicUserSelect
          }
        }
      });
    });
  }

  findAll() {
    return this.prisma.patient.findMany({
      include: {
        user: {
          select: publicUserSelect
        }
      },
      orderBy: { id: 'asc' }
    });
  }

  async findByUserId(userId: number) {
    return this.prisma.patient.findUnique({
      where: { userId },
      include: {
        user: {
          select: publicUserSelect
        }
      }
    });
  }

  async findById(id: number, currentUser: AuthenticatedUser) {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
      include: {
        user: {
          select: publicUserSelect
        }
      }
    });

    if (!patient) {
      throw new NotFoundException('Patient not found.');
    }

    if (currentUser.role === Role.PATIENT && patient.userId !== currentUser.id) {
      throw new ForbiddenException('You can only access your own patient profile.');
    }

    return patient;
  }

  async update(id: number, dto: UpdatePatientDto, currentUser: AuthenticatedUser) {
    const patient = await this.prisma.patient.findUnique({ where: { id } });

    if (!patient) {
      throw new NotFoundException('Patient not found.');
    }

    if (currentUser.role === Role.PATIENT && patient.userId !== currentUser.id) {
      throw new ForbiddenException('You can only update your own patient profile.');
    }

    if (dto.cpf && dto.cpf !== patient.cpf) {
      const cpfInUse = await this.prisma.patient.findUnique({ where: { cpf: dto.cpf } });

      if (cpfInUse) {
        throw new ConflictException('CPF already registered.');
      }
    }

    return this.prisma.patient.update({
      where: { id },
      data: {
        cpf: dto.cpf,
        birthDate: dto.birthDate ? new Date(dto.birthDate) : undefined,
        phone: dto.phone,
        address: dto.address
      },
      include: {
        user: {
          select: publicUserSelect
        }
      }
    });
  }
}
