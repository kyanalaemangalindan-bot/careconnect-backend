import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { AppointmentStatus } from '../common/enums/status.enum';
import { Doctor } from '../doctors/doctor.entity';
import { DoctorSchedule } from '../doctor-schedules/doctor-schedule.entity';
import { Notification } from '../notifications/notification.entity';
import { Patient } from '../patients/patient.entity';

@Entity('appointment')
export class Appointment {
  @PrimaryGeneratedColumn({ name: 'AppointmentID', type: 'int' })
  appointmentId: number;

  @Column({ name: 'PatientID', type: 'int' })
  patientId: number;

  @ManyToOne(() => Patient, (patient) => patient.appointments, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'PatientID' })
  patient: Patient;

  @Column({ name: 'DoctorID', type: 'int' })
  doctorId: number;

  @ManyToOne(() => Doctor, (doctor) => doctor.appointments, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'DoctorID' })
  doctor: Doctor;

  @Column({ name: 'ScheduleID', type: 'int' })
  scheduleId: number;

  @ManyToOne(() => DoctorSchedule, (schedule) => schedule.appointments, {
    onDelete: 'RESTRICT',
    nullable: false,
  })
  @JoinColumn({ name: 'ScheduleID' })
  schedule: DoctorSchedule;

  @Column({ name: 'AppointmentDate', type: 'date' })
  appointmentDate: string;

  @Column({ name: 'AppointmentTime', type: 'time' })
  appointmentTime: string;

  @Column({ name: 'Status', type: 'varchar', length: 20, default: AppointmentStatus.PENDING })
  status: string;

  @Column({ name: 'Reason', type: 'varchar', length: 255 })
  reason: string;

  @OneToMany(() => Notification, (notification) => notification.appointment)
  notifications: Notification[];
}
