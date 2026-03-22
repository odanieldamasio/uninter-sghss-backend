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
import { CreateDoctorDto } from './dto/create-doctor.dto';

@Injectable()
export class DoctorsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateDoctorDto) {
    const [existingEmail, existingCrm] = await Promise.all([
      this.prisma.user.findUnique({ where: { email: dto.user.email } }),
      this.prisma.doctor.findUnique({ where: { crm: dto.crm } })
    ]);

    if (existingEmail) {
      throw new ConflictException('Email already registered.');
    }

    if (existingCrm) {
      throw new ConflictException('CRM already registered.');
    }

    return this.prisma.$transaction(async (tx) => {
      const hashedPassword = await bcrypt.hash(dto.user.password, 10);

      const user = await tx.user.create({
        data: {
          name: dto.user.name,
          email: dto.user.email,
          password: hashedPassword,
          role: Role.DOCTOR
        }
      });

      return tx.doctor.create({
        data: {
          userId: user.id,
          crm: dto.crm,
          specialty: dto.specialty
        },
        include: {
          user: {
            select: publicUserSelect
          }
        }
      });
    });
  }

  findAll(currentUser: AuthenticatedUser) {
    if (currentUser.role === Role.DOCTOR) {
      return this.prisma.doctor.findMany({
        where: { userId: currentUser.id },
        include: {
          user: {
            select: publicUserSelect
          }
        },
        orderBy: { id: 'asc' }
      });
    }

    return this.prisma.doctor.findMany({
      include: {
        user: {
          select: publicUserSelect
        }
      },
      orderBy: { id: 'asc' }
    });
  }

  async findByUserId(userId: number) {
    return this.prisma.doctor.findUnique({
      where: { userId },
      include: {
        user: {
          select: publicUserSelect
        }
      }
    });
  }

  async findById(id: number, currentUser: AuthenticatedUser) {
    const doctor = await this.prisma.doctor.findUnique({
      where: { id },
      include: {
        user: {
          select: publicUserSelect
        }
      }
    });

    if (!doctor) {
      throw new NotFoundException('Doctor not found.');
    }

    if (currentUser.role === Role.DOCTOR && doctor.userId !== currentUser.id) {
      throw new ForbiddenException('You can only access your own doctor profile.');
    }

    return doctor;
  }
}
