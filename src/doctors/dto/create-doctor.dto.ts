import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested
} from 'class-validator';

export class CreateDoctorUserDto {
  @ApiProperty({ example: 'Dr. Alice Brown' })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'alice.brown@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'StrongPass@123', minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;
}

export class CreateDoctorDto {
  @ApiProperty({ type: CreateDoctorUserDto })
  @ValidateNested()
  @Type(() => CreateDoctorUserDto)
  user: CreateDoctorUserDto;

  @ApiProperty({ example: 'CRM-SP-12345' })
  @IsString()
  @MinLength(4)
  @MaxLength(30)
  crm: string;

  @ApiProperty({ example: 'Cardiology' })
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  specialty: string;
}
