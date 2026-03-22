import { ApiProperty } from '@nestjs/swagger';
import { AppointmentType } from '@prisma/client';
import { IsDateString, IsEnum, IsInt, Min } from 'class-validator';

export class CreateAppointmentDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  patientId: number;

  @ApiProperty({ example: 2 })
  @IsInt()
  @Min(1)
  doctorId: number;

  @ApiProperty({ example: '2026-03-20T13:00:00.000Z' })
  @IsDateString()
  date: string;

  @ApiProperty({ enum: AppointmentType, example: AppointmentType.PRESENTIAL })
  @IsEnum(AppointmentType)
  type: AppointmentType;
}
