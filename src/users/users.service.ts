import { Injectable, NotFoundException } from '@nestjs/common';

import { publicUserSelect } from '../common/constants/selects';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.user.findMany({
      select: publicUserSelect,
      orderBy: { id: 'asc' }
    });
  }

  async findById(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: publicUserSelect
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return user;
  }
}
