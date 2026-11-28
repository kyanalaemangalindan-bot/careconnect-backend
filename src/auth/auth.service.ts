import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Admin } from '../admins/admin.entity';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { Role } from '../common/enums/role.enum';
import { comparePassword } from '../common/utils/helpers';
import { Doctor } from '../doctors/doctor.entity';
import { Patient } from '../patients/patient.entity';
import { LoginDto } from './dto/login.dto';

interface Account {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  role: Role;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Admin) private readonly admins: Repository<Admin>,
    @InjectRepository(Doctor) private readonly doctors: Repository<Doctor>,
    @InjectRepository(Patient) private readonly patients: Repository<Patient>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(dto: LoginDto) {
    const accounts = await this.findAccountsByEmail(dto.email);

    for (const account of accounts) {
      if (await comparePassword(dto.password, account.password)) {
        const payload = { sub: account.id, email: account.email, role: account.role };
        return {
          accessToken: await this.jwt.signAsync(payload),
          tokenType: 'Bearer',
          expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '1h'),
          user: {
            id: account.id,
            email: account.email,
            firstName: account.firstName,
            lastName: account.lastName,
            role: account.role,
          },
        };
      }
    }

    throw new UnauthorizedException('Invalid email or password.');
  }

  async profile(user: AuthUser) {
    let record: Admin | Doctor | Patient | null = null;
    if (user.role === Role.ADMIN) record = await this.admins.findOneBy({ adminId: user.id });
    if (user.role === Role.DOCTOR) record = await this.doctors.findOneBy({ doctorId: user.id });
    if (user.role === Role.PATIENT) record = await this.patients.findOneBy({ patientId: user.id });
    if (!record) throw new NotFoundException('Account no longer exists.');
    return { role: user.role, ...record };
  }

  private async findAccountsByEmail(email: string): Promise<Account[]> {
    const [admin, doctor, patient] = await Promise.all([
      this.admins
        .createQueryBuilder('a')
        .addSelect('a.password')
        .where('a.email = :email', { email })
        .getOne(),
      this.doctors
        .createQueryBuilder('d')
        .addSelect('d.password')
        .where('d.email = :email', { email })
        .getOne(),
      this.patients
        .createQueryBuilder('p')
        .addSelect('p.password')
        .where('p.email = :email', { email })
        .getOne(),
    ]);

    const accounts: Account[] = [];
    if (admin) accounts.push({ ...admin, id: admin.adminId, role: Role.ADMIN });
    if (doctor) accounts.push({ ...doctor, id: doctor.doctorId, role: Role.DOCTOR });
    if (patient) accounts.push({ ...patient, id: patient.patientId, role: Role.PATIENT });
    return accounts;
  }
}
