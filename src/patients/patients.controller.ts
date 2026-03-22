import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put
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
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { PatientsService } from './patients.service';

@ApiTags('Patients')
@ApiBearerAuth()
@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Post()
  @Roles(Role.ADMIN)
  @ApiOkResponse({ description: 'Create patient and linked user.' })
  @ApiConflictResponse({ description: 'Email or CPF already exists.' })
  create(@Body() dto: CreatePatientDto) {
    return this.patientsService.create(dto);
  }

  @Get()
  @Roles(Role.ADMIN, Role.DOCTOR)
  @ApiOkResponse({ description: 'List all patients.' })
  findAll() {
    return this.patientsService.findAll();
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.DOCTOR, Role.PATIENT)
  @ApiOkResponse({ description: 'Get patient by id.' })
  @ApiForbiddenResponse({ description: 'Patient can only access own profile.' })
  findById(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: AuthenticatedUser
  ) {
    return this.patientsService.findById(id, currentUser);
  }

  @Put(':id')
  @Roles(Role.ADMIN, Role.PATIENT)
  @ApiOkResponse({ description: 'Update patient by id.' })
  @ApiForbiddenResponse({ description: 'Patient can only update own profile.' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePatientDto,
    @CurrentUser() currentUser: AuthenticatedUser
  ) {
    return this.patientsService.update(id, dto, currentUser);
  }
}
