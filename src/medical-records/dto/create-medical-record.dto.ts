import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, MaxLength, Min } from 'class-validator';

export class CreateMedicalRecordDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  appointmentId: number;

  @ApiProperty({ example: 'Acute sinusitis' })
  @IsString()
  @MaxLength(255)
  diagnosis: string;

  @ApiProperty({ example: 'Amoxicillin 500mg every 8h for 7 days' })
  @IsString()
  @MaxLength(500)
  prescription: string;

  @ApiProperty({ example: 'Patient should return in 7 days for reassessment.' })
  @IsString()
  @MaxLength(1000)
  notes: string;
}
