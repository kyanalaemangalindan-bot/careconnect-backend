import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, FindOptionsWhere, Repository } from 'typeorm';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { Role } from '../common/enums/role.enum';
import {
  AppointmentStatus,
  NotificationStatus,
  NotificationType,
  ScheduleStatus,
} from '../common/enums/status.enum';
import { normalizeTime } from '../common/utils/helpers';
import { Doctor } from '../doctors/doctor.entity';
import { DoctorSchedule } from '../doctor-schedules/doctor-schedule.entity';
import { Notification } from '../notifications/notification.entity';
import { Patient } from '../patients/patient.entity';
import { Appointment } from './appointment.entity';
import {
  AppointmentQueryDto,
  CreateAppointmentDto,
  ReplaceAppointmentDto,
  UpdateAppointmentDto,
} from './dto/appointment.dto';

const isActive = (status: string) => status !== AppointmentStatus.CANCELLED;

@Injectable()
export class AppointmentsService {
  constructor(
    @InjectRepository(Appointment) private readonly repo: Repository<Appointment>,
    private readonly dataSource: DataSource,
  ) {}

  findAll(query: AppointmentQueryDto, user: AuthUser) {
    const where: FindOptionsWhere<Appointment> = {};
    if (query.patientId) where.patientId = query.patientId;
    if (query.doctorId) where.doctorId = query.doctorId;
    if (query.status) where.status = query.status;
    if (query.appointmentDate) where.appointmentDate = query.appointmentDate;
    if (user.role === Role.PATIENT) where.patientId = user.id;
    if (user.role === Role.DOCTOR) where.doctorId = user.id;
    return this.repo.find({ where, order: { appointmentDate: 'ASC', appointmentTime: 'ASC' } });
  }

  async findOne(id: number, user: AuthUser) {
    const appointment = await this.getOrFail(this.repo.manager, id);
    this.assertCanAccess(appointment, user);
    return appointment;
  }

  async create(dto: CreateAppointmentDto, user: AuthUser) {
    if (user.role === Role.PATIENT && dto.patientId !== user.id) {
      throw new ForbiddenException('Patients can only book appointments for themselves.');
    }
    const status = user.role === Role.PATIENT ? AppointmentStatus.PENDING : (dto.status ?? AppointmentStatus.PENDING);

    return this.dataSource.transaction(async (m) => {
      const appointment = m.create(Appointment, {
        ...dto,
        appointmentTime: normalizeTime(dto.appointmentTime),
        status,
      });
      await this.assertPatientExists(m, appointment.patientId);
      const schedule = await this.validateBooking(m, appointment);

      if (isActive(status)) {
        this.assertScheduleFree(schedule);
        schedule.status = ScheduleStatus.UNAVAILABLE;
        await m.save(schedule);
      }

      const saved = await m.save(appointment);
      await this.notify(
        m,
        saved,
        `Your appointment on ${saved.appointmentDate} at ${saved.appointmentTime} has been booked (${saved.status}).`,
      );
      return saved;
    });
  }

  async update(id: number, dto: UpdateAppointmentDto | ReplaceAppointmentDto, user: AuthUser) {
    return this.dataSource.transaction(async (m) => {
      const appointment = await this.getOrFail(m, id, true);
      this.assertCanAccess(appointment, user);
      this.assertRoleCanChange(dto, user);

      const before = { ...appointment };
      Object.assign(appointment, dto);
      appointment.appointmentTime = normalizeTime(appointment.appointmentTime);

      if (appointment.patientId !== before.patientId) {
        await this.assertPatientExists(m, appointment.patientId);
      }
      const schedule = await this.validateBooking(m, appointment);

      const slotChanged = appointment.scheduleId !== before.scheduleId;
      const wasActive = isActive(before.status);
      const nowActive = isActive(appointment.status);

      if (wasActive && (slotChanged || !nowActive)) {
        await m.update(DoctorSchedule, { scheduleId: before.scheduleId }, { status: ScheduleStatus.AVAILABLE });
        if (!slotChanged) schedule.status = ScheduleStatus.AVAILABLE;
      }
      if (nowActive && (slotChanged || !wasActive)) {
        this.assertScheduleFree(schedule);
        schedule.status = ScheduleStatus.UNAVAILABLE;
        await m.save(schedule);
      }

      await m.save(appointment);

      if (appointment.status !== before.status) {
        await this.notify(
          m,
          appointment,
          `Your appointment on ${appointment.appointmentDate} at ${appointment.appointmentTime} has been ${appointment.status.toLowerCase()}.`,
        );
      } else if (
        slotChanged ||
        appointment.appointmentDate !== before.appointmentDate ||
        appointment.appointmentTime !== before.appointmentTime
      ) {
        await this.notify(
          m,
          appointment,
          `Your appointment has been rescheduled to ${appointment.appointmentDate} at ${appointment.appointmentTime}.`,
        );
      }

      return this.getOrFail(m, id);
    });
  }

  async remove(id: number, user: AuthUser) {
    await this.dataSource.transaction(async (m) => {
      const appointment = await this.getOrFail(m, id, true);
      this.assertCanAccess(appointment, user);
      if (isActive(appointment.status) && appointment.status !== AppointmentStatus.COMPLETED) {
        await m.update(DoctorSchedule, { scheduleId: appointment.scheduleId }, { status: ScheduleStatus.AVAILABLE });
      }
      await m.delete(Appointment, id);
    });
  }


  private async validateBooking(m: EntityManager, appointment: Appointment) {
    if (!(await m.existsBy(Doctor, { doctorId: appointment.doctorId }))) {
      throw new NotFoundException({
        message: 'Doctor not found.',
        errors: [`No doctor exists with ID ${appointment.doctorId}.`],
      });
    }

    const schedule = await m.findOne(DoctorSchedule, {
      where: { scheduleId: appointment.scheduleId },
      lock: { mode: 'pessimistic_write' }, 
    });
    if (!schedule) {
      throw new NotFoundException({
        message: 'Schedule not found.',
        errors: [`No doctor schedule exists with ID ${appointment.scheduleId}.`],
      });
    }

    const errors: string[] = [];
    if (schedule.doctorId !== appointment.doctorId) {
      errors.push('The selected schedule does not belong to the selected doctor.');
    }
    if (appointment.appointmentDate !== schedule.scheduleDate) {
      errors.push(`appointmentDate must match the schedule date (${schedule.scheduleDate}).`);
    }
    if (appointment.appointmentTime < schedule.startTime || appointment.appointmentTime >= schedule.endTime) {
      errors.push(`appointmentTime must be within the schedule (${schedule.startTime} - ${schedule.endTime}).`);
    }
    if (errors.length) throw new BadRequestException({ message: 'Invalid appointment data.', errors });

    return schedule;
  }

  private assertScheduleFree(schedule: DoctorSchedule) {
    if (schedule.status !== ScheduleStatus.AVAILABLE) {
      throw new ConflictException({
        message: 'Appointment conflict.',
        errors: ['The selected doctor schedule is already occupied.'],
      });
    }
  }

  private async assertPatientExists(m: EntityManager, patientId: number) {
    if (!(await m.existsBy(Patient, { patientId }))) {
      throw new NotFoundException({
        message: 'Patient not found.',
        errors: [`No patient exists with ID ${patientId}.`],
      });
    }
  }

  private assertCanAccess(appointment: Appointment, user: AuthUser) {
    if (user.role === Role.PATIENT && appointment.patientId !== user.id) {
      throw new ForbiddenException('Patients can only access their own appointments.');
    }
    if (user.role === Role.DOCTOR && appointment.doctorId !== user.id) {
      throw new ForbiddenException('Doctors can only access appointments assigned to them.');
    }
  }

  private assertRoleCanChange(dto: UpdateAppointmentDto, user: AuthUser) {
    if (user.role === Role.PATIENT) {
      if (dto.patientId !== undefined && dto.patientId !== user.id) {
        throw new ForbiddenException('Patients cannot move an appointment to another patient.');
      }
      if (dto.status && ![AppointmentStatus.PENDING, AppointmentStatus.CANCELLED].includes(dto.status)) {
        throw new ForbiddenException('Patients can only set an appointment to Pending or Cancelled.');
      }
    }
    if (user.role === Role.DOCTOR && dto.doctorId !== undefined && dto.doctorId !== user.id) {
      throw new ForbiddenException('Doctors cannot reassign appointments to another doctor.');
    }
  }

  private async notify(m: EntityManager, appointment: Appointment, message: string) {
    await m.save(
      m.create(Notification, {
        appointmentId: appointment.appointmentId,
        patientId: appointment.patientId,
        message,
        notificationType: NotificationType.SMS,
        sentDate: new Date(),
        status: NotificationStatus.SENT,
      }),
    );
  }

  private async getOrFail(m: EntityManager, id: number, lock = false) {
    const appointment = await m.findOne(Appointment, {
      where: { appointmentId: id },
      ...(lock ? { lock: { mode: 'pessimistic_write' as const } } : {}),
    });
    if (!appointment) {
      throw new NotFoundException({
        message: 'Appointment not found.',
        errors: [`No appointment exists with ID ${id}.`],
      });
    }
    return appointment;
  }
}
