import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested
} from 'class-validator';

export class CreatePatientUserDto {
  @ApiProperty({ example: 'Maria Silva' })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'maria@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'StrongPass@123', minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;
}

export class CreatePatientDto {
  @ApiProperty({ type: CreatePatientUserDto })
  @ValidateNested()
  @Type(() => CreatePatientUserDto)
  user: CreatePatientUserDto;

  @ApiProperty({ example: '12345678900' })
  @IsString()
  @MinLength(11)
  @MaxLength(14)
  cpf: string;

  @ApiProperty({ example: '1990-05-20T00:00:00.000Z' })
  @IsDateString()
  birthDate: string;

  @ApiProperty({ example: '+55 11 99999-0000' })
  @IsString()
  @MinLength(8)
  @MaxLength(30)
  phone: string;

  @ApiProperty({ example: 'Rua A, 123 - Sao Paulo/SP' })
  @IsString()
  @MinLength(5)
  @MaxLength(255)
  address: string;
}
