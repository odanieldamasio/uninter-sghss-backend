import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiTags
} from '@nestjs/swagger';
import { Role } from '@prisma/client';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';

@ApiTags('Appointments')
@ApiBearerAuth()
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Post()
  @Roles(Role.ADMIN, Role.DOCTOR, Role.PATIENT)
  @ApiOkResponse({ description: 'Create appointment.' })
  @ApiConflictResponse({ description: 'Doctor has a conflict at this datetime.' })
  create(
    @Body() dto: CreateAppointmentDto,
    @CurrentUser() currentUser: AuthenticatedUser
  ) {
    return this.appointmentsService.create(dto, currentUser);
  }

  @Get()
  @Roles(Role.ADMIN, Role.DOCTOR, Role.PATIENT)
  @ApiOkResponse({ description: 'List appointments based on role/ownership.' })
  findAll(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.appointmentsService.findAll(currentUser);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.DOCTOR, Role.PATIENT)
  @ApiOkResponse({ description: 'Cancel appointment by id (status = CANCELED).' })
  @ApiForbiddenResponse({ description: 'Only owner doctor/patient or admin can cancel.' })
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: AuthenticatedUser
  ) {
    return this.appointmentsService.cancel(id, currentUser);
  }
}
