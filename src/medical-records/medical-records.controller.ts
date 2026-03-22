import {
  Body,
  Controller,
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
import { CreateMedicalRecordDto } from './dto/create-medical-record.dto';
import { MedicalRecordsService } from './medical-records.service';

@ApiTags('Medical Records')
@ApiBearerAuth()
@Controller('records')
export class MedicalRecordsController {
  constructor(private readonly medicalRecordsService: MedicalRecordsService) {}

  @Post()
  @Roles(Role.ADMIN, Role.DOCTOR)
  @ApiOkResponse({ description: 'Create medical record for appointment.' })
  @ApiConflictResponse({ description: 'Record already exists for appointment.' })
  @ApiForbiddenResponse({ description: 'Doctor can only create for own appointments.' })
  create(
    @Body() dto: CreateMedicalRecordDto,
    @CurrentUser() currentUser: AuthenticatedUser
  ) {
    return this.medicalRecordsService.create(dto, currentUser);
  }

  @Get(':patientId')
  @Roles(Role.ADMIN, Role.DOCTOR, Role.PATIENT)
  @ApiOkResponse({ description: 'Get records by patient id.' })
  @ApiForbiddenResponse({ description: 'Ownership restrictions apply.' })
  findByPatientId(
    @Param('patientId', ParseIntPipe) patientId: number,
    @CurrentUser() currentUser: AuthenticatedUser
  ) {
    return this.medicalRecordsService.findByPatientId(patientId, currentUser);
  }
}
