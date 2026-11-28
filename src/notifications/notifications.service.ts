import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Appointment } from '../appointments/appointment.entity';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { Role } from '../common/enums/role.enum';
import { NotificationStatus } from '../common/enums/status.enum';
import {
  CreateNotificationDto,
  NotificationQueryDto,
  ReplaceNotificationDto,
  UpdateNotificationDto,
} from './dto/notification.dto';
import { Notification } from './notification.entity';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification) private readonly repo: Repository<Notification>,
    @InjectRepository(Appointment) private readonly appointments: Repository<Appointment>,
  ) {}

  findAll(query: NotificationQueryDto, user: AuthUser) {
    const qb = this.repo.createQueryBuilder('n').orderBy('n.notificationId', 'ASC');

    if (user.role === Role.PATIENT) qb.andWhere('n.patientId = :uid', { uid: user.id });
    if (user.role === Role.DOCTOR) {
      qb.innerJoin('n.appointment', 'a').andWhere('a.doctorId = :uid', { uid: user.id });
    }
    if (query.patientId) qb.andWhere('n.patientId = :patientId', { patientId: query.patientId });
    if (query.appointmentId) qb.andWhere('n.appointmentId = :appointmentId', { appointmentId: query.appointmentId });
    if (query.status) qb.andWhere('n.status = :status', { status: query.status });
    if (query.notificationType) qb.andWhere('n.notificationType = :type', { type: query.notificationType });

    return qb.getMany();
  }

  async findOne(id: number, user: AuthUser) {
    const notification = await this.getOrFail(id);
    if (user.role === Role.PATIENT && notification.patientId !== user.id) {
      throw new ForbiddenException('Patients can only access their own notifications.');
    }
    if (user.role === Role.DOCTOR) {
      const appointment = await this.appointments.findOneBy({ appointmentId: notification.appointmentId });
      if (appointment?.doctorId !== user.id) {
        throw new ForbiddenException('Doctors can only access notifications for their own appointments.');
      }
    }
    return notification;
  }

  async create(dto: CreateNotificationDto) {
    await this.assertMatchesAppointment(dto.appointmentId, dto.patientId);
    const notification = this.repo.create({
      ...dto,
      sentDate: dto.sentDate ? new Date(dto.sentDate) : new Date(),
      status: dto.status ?? NotificationStatus.SENT,
    });
    return this.repo.save(notification);
  }

  async update(id: number, dto: UpdateNotificationDto | ReplaceNotificationDto) {
    const notification = await this.getOrFail(id);
    const { sentDate, ...fields } = dto;
    Object.assign(notification, fields);
    if (sentDate) notification.sentDate = new Date(sentDate);

    await this.assertMatchesAppointment(notification.appointmentId, notification.patientId);
    await this.repo.save(notification);
    return this.getOrFail(id);
  }

  async remove(id: number) {
    await this.getOrFail(id);
    await this.repo.delete(id);
  }

  private async assertMatchesAppointment(appointmentId: number, patientId: number) {
    const appointment = await this.appointments.findOneBy({ appointmentId });
    if (!appointment) {
      throw new NotFoundException({
        message: 'Appointment not found.',
        errors: [`No appointment exists with ID ${appointmentId}.`],
      });
    }
    if (appointment.patientId !== patientId) {
      throw new BadRequestException({
        message: 'Invalid notification data.',
        errors: [`Appointment ${appointmentId} does not belong to patient ${patientId}.`],
      });
    }
  }

  private async getOrFail(id: number) {
    const notification = await this.repo.findOneBy({ notificationId: id });
    if (!notification) {
      throw new NotFoundException({
        message: 'Notification not found.',
        errors: [`No notification exists with ID ${id}.`],
      });
    }
    return notification;
  }
}
