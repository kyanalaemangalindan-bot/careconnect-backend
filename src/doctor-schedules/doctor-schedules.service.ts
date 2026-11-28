import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Not, Repository } from 'typeorm';
import { Appointment } from '../appointments/appointment.entity';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { Role } from '../common/enums/role.enum';
import { ScheduleStatus } from '../common/enums/status.enum';
import { normalizeTime } from '../common/utils/helpers';
import { Doctor } from '../doctors/doctor.entity';
import { DoctorSchedule } from './doctor-schedule.entity';
import {
  CreateDoctorScheduleDto,
  DoctorScheduleQueryDto,
  ReplaceDoctorScheduleDto,
  UpdateDoctorScheduleDto,
} from './dto/doctor-schedule.dto';

@Injectable()
export class DoctorSchedulesService {
  constructor(
    @InjectRepository(DoctorSchedule) private readonly repo: Repository<DoctorSchedule>,
    @InjectRepository(Doctor) private readonly doctors: Repository<Doctor>,
    @InjectRepository(Appointment) private readonly appointments: Repository<Appointment>,
  ) {}

  findAll(query: DoctorScheduleQueryDto) {
    const where: FindOptionsWhere<DoctorSchedule> = {};
    if (query.doctorId) where.doctorId = query.doctorId;
    if (query.status) where.status = query.status;
    if (query.scheduleDate) where.scheduleDate = query.scheduleDate;
    return this.repo.find({ where, order: { scheduleDate: 'ASC', startTime: 'ASC' } });
  }

  findOne(id: number) {
    return this.getOrFail(id);
  }

  async create(dto: CreateDoctorScheduleDto, user: AuthUser) {
    this.assertDoctorOwnsDoctorId(dto.doctorId, user);
    const schedule = this.repo.create({
      ...dto,
      startTime: normalizeTime(dto.startTime),
      endTime: normalizeTime(dto.endTime),
      status: dto.status ?? ScheduleStatus.AVAILABLE,
    });
    await this.validate(schedule);
    return this.repo.save(schedule);
  }

  async update(id: number, dto: UpdateDoctorScheduleDto | ReplaceDoctorScheduleDto, user: AuthUser) {
    const schedule = await this.getOrFail(id);
    this.assertDoctorOwnsDoctorId(schedule.doctorId, user);
    if (dto.doctorId !== undefined) this.assertDoctorOwnsDoctorId(dto.doctorId, user);

    Object.assign(schedule, dto);
    schedule.startTime = normalizeTime(schedule.startTime);
    schedule.endTime = normalizeTime(schedule.endTime);
    await this.validate(schedule, id);
    await this.repo.save(schedule);
    return this.getOrFail(id);
  }

  async remove(id: number, user: AuthUser) {
    const schedule = await this.getOrFail(id);
    this.assertDoctorOwnsDoctorId(schedule.doctorId, user);
    if (await this.appointments.existsBy({ scheduleId: id })) {
      throw new ConflictException({
        message: 'Schedule cannot be deleted.',
        errors: ['This schedule is linked to existing appointments.'],
      });
    }
    await this.repo.delete(id);
  }

  private async validate(schedule: DoctorSchedule, excludeId?: number) {
    if (!(await this.doctors.existsBy({ doctorId: schedule.doctorId }))) {
      throw new NotFoundException({
        message: 'Doctor not found.',
        errors: [`No doctor exists with ID ${schedule.doctorId}.`],
      });
    }
    if (schedule.endTime <= schedule.startTime) {
      throw new BadRequestException({
        message: 'Invalid schedule data.',
        errors: ['endTime must be later than startTime.'],
      });
    }
    const duplicate = await this.repo.existsBy({
      doctorId: schedule.doctorId,
      scheduleDate: schedule.scheduleDate,
      startTime: schedule.startTime,
      ...(excludeId ? { scheduleId: Not(excludeId) } : {}),
    });
    if (duplicate) {
      throw new ConflictException({
        message: 'Schedule conflict.',
        errors: ['The doctor already has a schedule starting at that date and time.'],
      });
    }
  }

  private assertDoctorOwnsDoctorId(doctorId: number, user: AuthUser) {
    if (user.role === Role.DOCTOR && user.id !== doctorId) {
      throw new ForbiddenException('Doctors can only manage their own schedules.');
    }
  }

  private async getOrFail(id: number) {
    const schedule = await this.repo.findOneBy({ scheduleId: id });
    if (!schedule) {
      throw new NotFoundException({
        message: 'Schedule not found.',
        errors: [`No doctor schedule exists with ID ${id}.`],
      });
    }
    return schedule;
  }
}
