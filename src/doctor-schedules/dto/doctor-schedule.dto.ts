import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Matches, Min } from 'class-validator';
import { ScheduleStatus } from '../../common/enums/status.enum';
import { DATE_REGEX, TIME_REGEX } from '../../common/utils/helpers';

export class CreateDoctorScheduleDto {
  @IsInt()
  @Min(1)
  doctorId: number;

  @Matches(DATE_REGEX, { message: 'scheduleDate must be in YYYY-MM-DD format' })
  scheduleDate: string;

  @Matches(TIME_REGEX, { message: 'startTime must be in HH:mm:ss format' })
  startTime: string;

  @Matches(TIME_REGEX, { message: 'endTime must be in HH:mm:ss format' })
  endTime: string;

  @IsOptional()
  @IsEnum(ScheduleStatus, { message: 'status must be Available or Unavailable' })
  status?: ScheduleStatus;
}

export class ReplaceDoctorScheduleDto extends CreateDoctorScheduleDto {}

export class UpdateDoctorScheduleDto extends PartialType(CreateDoctorScheduleDto) {}

export class DoctorScheduleQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  doctorId?: number;

  @IsOptional()
  @IsEnum(ScheduleStatus, { message: 'status must be Available or Unavailable' })
  status?: ScheduleStatus;

  @IsOptional()
  @Matches(DATE_REGEX, { message: 'scheduleDate must be in YYYY-MM-DD format' })
  scheduleDate?: string;
}
