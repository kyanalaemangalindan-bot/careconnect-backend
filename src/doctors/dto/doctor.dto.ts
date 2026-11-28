import { PartialType } from '@nestjs/mapped-types';
import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { PH_PHONE_REGEX } from '../../common/utils/helpers';

export class CreateDoctorDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  firstName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  lastName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  specialization: string;

  @IsEmail({}, { message: 'email must be a valid email address' })
  @MaxLength(100)
  email: string;

  @Matches(PH_PHONE_REGEX, { message: 'phoneNumber must be a valid mobile number (e.g. 09171234567)' })
  phoneNumber: string;

  @IsString()
  @MinLength(8, { message: 'password must be at least 8 characters' })
  @MaxLength(64)
  password: string;
}

export class ReplaceDoctorDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  firstName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  lastName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  specialization: string;

  @IsEmail({}, { message: 'email must be a valid email address' })
  @MaxLength(100)
  email: string;

  @Matches(PH_PHONE_REGEX, { message: 'phoneNumber must be a valid mobile number (e.g. 09171234567)' })
  phoneNumber: string;

  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'password must be at least 8 characters' })
  @MaxLength(64)
  password?: string;
}

export class UpdateDoctorDto extends PartialType(CreateDoctorDto) {}

export class DoctorQueryDto {
  @IsOptional()
  @IsString()
  specialization?: string;
}
