import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsISO8601, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { NotificationStatus, NotificationType } from '../../common/enums/status.enum';

const TYPE_MSG = 'notificationType must be SMS or Email';
const STATUS_MSG = 'status must be Sent or Failed';

export class CreateNotificationDto {
  @IsInt()
  @Min(1)
  appointmentId: number;

  @IsInt()
  @Min(1)
  patientId: number;

  @IsString()
  @IsNotEmpty({ message: 'message is required' })
  @MaxLength(255)
  message: string;

  @IsEnum(NotificationType, { message: TYPE_MSG })
  notificationType: NotificationType;

  @IsOptional()
  @IsISO8601({}, { message: 'sentDate must be an ISO 8601 date-time (e.g. 2026-10-24T09:00:00Z)' })
  sentDate?: string;

  @IsOptional()
  @IsEnum(NotificationStatus, { message: STATUS_MSG })
  status?: NotificationStatus;
}

export class ReplaceNotificationDto extends CreateNotificationDto {
  @IsISO8601({}, { message: 'sentDate must be an ISO 8601 date-time (e.g. 2026-10-24T09:00:00Z)' })
  sentDate: string;

  @IsEnum(NotificationStatus, { message: STATUS_MSG })
  status: NotificationStatus;
}

export class UpdateNotificationDto extends PartialType(CreateNotificationDto) {}

export class NotificationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  patientId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  appointmentId?: number;

  @IsOptional()
  @IsEnum(NotificationStatus, { message: STATUS_MSG })
  status?: NotificationStatus;

  @IsOptional()
  @IsEnum(NotificationType, { message: TYPE_MSG })
  notificationType?: NotificationType;
}
