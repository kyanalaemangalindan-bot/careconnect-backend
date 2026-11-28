import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { Role } from '../common/enums/role.enum';
import { hashPassword } from '../common/utils/helpers';
import { CreatePatientDto, PatientQueryDto, ReplacePatientDto, UpdatePatientDto } from './dto/patient.dto';
import { Patient } from './patient.entity';

@Injectable()
export class PatientsService {
  constructor(@InjectRepository(Patient) private readonly repo: Repository<Patient>) {}

  findAll(query: PatientQueryDto, user: AuthUser) {
    const where: FindOptionsWhere<Patient> = {};
    if (query.email) where.email = query.email;
    if (user.role === Role.PATIENT) where.patientId = user.id;
    return this.repo.find({ where, order: { patientId: 'ASC' } });
  }

  async findOne(id: number, user: AuthUser) {
    this.assertCanAccess(id, user);
    return this.getOrFail(id);
  }

  async create(dto: CreatePatientDto) {
    await this.assertEmailFree(dto.email);
    const patient = this.repo.create({ ...dto, password: await hashPassword(dto.password) });
    return this.repo.save(patient);
  }

  async update(id: number, dto: UpdatePatientDto, user: AuthUser) {
    this.assertCanAccess(id, user);
    const patient = await this.getOrFail(id);
    if (dto.email && dto.email !== patient.email) await this.assertEmailFree(dto.email);

    Object.assign(patient, dto);
    if (dto.password) patient.password = await hashPassword(dto.password);
    await this.repo.save(patient);
    return this.getOrFail(id);
  }

  replace(id: number, dto: ReplacePatientDto, user: AuthUser) {
    return this.update(id, dto, user);
  }

  async remove(id: number) {
    await this.getOrFail(id);
    await this.repo.delete(id);
  }

  private async getOrFail(id: number) {
    const patient = await this.repo.findOneBy({ patientId: id });
    if (!patient) {
      throw new NotFoundException({
        message: 'Patient not found.',
        errors: [`No patient exists with ID ${id}.`],
      });
    }
    return patient;
  }

  private assertCanAccess(id: number, user: AuthUser) {
    if (user.role === Role.PATIENT && user.id !== id) {
      throw new ForbiddenException('Patients can only access their own record.');
    }
  }

  private async assertEmailFree(email: string) {
    if (await this.repo.existsBy({ email })) {
      throw new ConflictException({
        message: 'Email is already registered.',
        errors: [`A patient account with email ${email} already exists.`],
      });
    }
  }
}
