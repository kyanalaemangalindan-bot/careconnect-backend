import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { Appointment } from '../appointments/appointment.entity';
import { hashPassword } from '../common/utils/helpers';
import { Doctor } from './doctor.entity';
import { CreateDoctorDto, DoctorQueryDto, ReplaceDoctorDto, UpdateDoctorDto } from './dto/doctor.dto';

@Injectable()
export class DoctorsService {
  constructor(
    @InjectRepository(Doctor) private readonly repo: Repository<Doctor>,
    @InjectRepository(Appointment) private readonly appointments: Repository<Appointment>,
  ) {}

  findAll(query: DoctorQueryDto) {
    const where: FindOptionsWhere<Doctor> = {};
    if (query.specialization) where.specialization = query.specialization;
    return this.repo.find({ where, order: { doctorId: 'ASC' } });
  }

  findOne(id: number) {
    return this.getOrFail(id);
  }

  async create(dto: CreateDoctorDto) {
    await this.assertEmailFree(dto.email);
    const doctor = this.repo.create({ ...dto, password: await hashPassword(dto.password) });
    return this.repo.save(doctor);
  }

  async update(id: number, dto: UpdateDoctorDto | ReplaceDoctorDto) {
    const doctor = await this.getOrFail(id);
    if (dto.email && dto.email !== doctor.email) await this.assertEmailFree(dto.email);

    const { password, ...fields } = dto;
    Object.assign(doctor, fields);
    if (password) doctor.password = await hashPassword(password);
    await this.repo.save(doctor);
    return this.getOrFail(id);
  }

  async remove(id: number) {
    await this.getOrFail(id);
    if (await this.appointments.existsBy({ doctorId: id })) {
      throw new ConflictException({
        message: 'Doctor cannot be deleted.',
        errors: ['This doctor still has appointment records.'],
      });
    }
    await this.repo.delete(id);
  }

  private async getOrFail(id: number) {
    const doctor = await this.repo.findOneBy({ doctorId: id });
    if (!doctor) {
      throw new NotFoundException({
        message: 'Doctor not found.',
        errors: [`No doctor exists with ID ${id}.`],
      });
    }
    return doctor;
  }

  private async assertEmailFree(email: string) {
    if (await this.repo.existsBy({ email })) {
      throw new ConflictException({
        message: 'Email is already registered.',
        errors: [`A doctor account with email ${email} already exists.`],
      });
    }
  }
}
