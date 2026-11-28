import { Exclude } from 'class-transformer';
import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Appointment } from '../appointments/appointment.entity';
import { DoctorSchedule } from '../doctor-schedules/doctor-schedule.entity';

@Entity('doctor')
export class Doctor {
  @PrimaryGeneratedColumn({ name: 'DoctorID', type: 'int' })
  doctorId: number;

  @Column({ name: 'FirstName', type: 'varchar', length: 50 })
  firstName: string;

  @Column({ name: 'LastName', type: 'varchar', length: 50 })
  lastName: string;

  @Column({ name: 'Specialization', type: 'varchar', length: 100 })
  specialization: string;

  @Column({ name: 'Email', type: 'varchar', length: 100, unique: true })
  email: string;

  @Column({ name: 'PhoneNumber', type: 'varchar', length: 20 })
  phoneNumber: string;


  @Exclude()
  @Column({ name: 'Password', type: 'varchar', length: 255, select: false })
  password: string;

  @OneToMany(() => DoctorSchedule, (schedule) => schedule.doctor)
  schedules: DoctorSchedule[];

  @OneToMany(() => Appointment, (appointment) => appointment.doctor)
  appointments: Appointment[];
}
