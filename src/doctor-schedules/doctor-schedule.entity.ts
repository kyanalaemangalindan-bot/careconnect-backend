import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { ScheduleStatus } from '../common/enums/status.enum';
import { Appointment } from '../appointments/appointment.entity';
import { Doctor } from '../doctors/doctor.entity';

@Entity('doctor_schedule')
@Unique('UQ_doctor_schedule_slot', ['doctorId', 'scheduleDate', 'startTime'])
export class DoctorSchedule {
  @PrimaryGeneratedColumn({ name: 'ScheduleID', type: 'int' })
  scheduleId: number;

  @Column({ name: 'DoctorID', type: 'int' })
  doctorId: number;

  @ManyToOne(() => Doctor, (doctor) => doctor.schedules, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'DoctorID' })
  doctor: Doctor;

  @Column({ name: 'ScheduleDate', type: 'date' })
  scheduleDate: string;

  @Column({ name: 'StartTime', type: 'time' })
  startTime: string;

  @Column({ name: 'EndTime', type: 'time' })
  endTime: string;

  @Column({ name: 'Status', type: 'varchar', length: 20, default: ScheduleStatus.AVAILABLE })
  status: string;

  @OneToMany(() => Appointment, (appointment) => appointment.schedule)
  appointments: Appointment[];
}
