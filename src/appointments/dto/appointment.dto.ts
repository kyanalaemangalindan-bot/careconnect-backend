import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';
import { AppointmentStatus } from '../../common/enums/status.enum';
import { DATE_REGEX, TIME_REGEX } from '../../common/utils/helpers';

const STATUS_MSG = 'status must be one of: Pending, Confirmed, Completed, Cancelled';

export class CreateAppointmentDto {
  @IsInt()
  @Min(1)
  patientId: number;

  @IsInt()
  @Min(1)
  doctorId: number;

  @IsInt()
  @Min(1)
  scheduleId: number;

  @Matches(DATE_REGEX, { message: 'appointmentDate must be in YYYY-MM-DD format' })
  appointmentDate: string;

  @Matches(TIME_REGEX, { message: 'appointmentTime must be in HH:mm:ss format' })
  appointmentTime: string;

  @IsOptional()
  @IsEnum(AppointmentStatus, { message: STATUS_MSG })
  status?: AppointmentStatus;

  @IsString()
  @IsNotEmpty({ message: 'reason is required' })
  @MaxLength(255)
  reason: string;
}

export class ReplaceAppointmentDto extends CreateAppointmentDto {
  @IsEnum(AppointmentStatus, { message: STATUS_MSG })
  status: AppointmentStatus;
}

export class UpdateAppointmentDto extends PartialType(CreateAppointmentDto) {}

export class AppointmentQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  patientId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  doctorId?: number;

  @IsOptional()
  @IsEnum(AppointmentStatus, { message: STATUS_MSG })
  status?: AppointmentStatus;

  @IsOptional()
  @Matches(DATE_REGEX, { message: 'appointmentDate must be in YYYY-MM-DD format' })
  appointmentDate?: string;
}
