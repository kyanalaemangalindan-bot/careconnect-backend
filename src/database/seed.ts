import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { Admin } from '../admins/admin.entity';
import { AppModule } from '../app.module';
import { Appointment } from '../appointments/appointment.entity';
import { AppointmentStatus, NotificationStatus, NotificationType, ScheduleStatus } from '../common/enums/status.enum';
import { hashPassword } from '../common/utils/helpers';
import { Doctor } from '../doctors/doctor.entity';
import { DoctorSchedule } from '../doctor-schedules/doctor-schedule.entity';
import { Notification } from '../notifications/notification.entity';
import { Patient } from '../patients/patient.entity';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const ds = app.get(DataSource);

  if (process.argv.includes('--fresh')) {
    console.log('Dropping and recreating all tables...');
    await ds.synchronize(true);
  }

  if ((await ds.getRepository(Admin).count()) > 0) {
    console.log('Database already has data. Run "npm run seed -- --fresh" to reset it.');
    await app.close();
    return;
  }

  const admin = await ds.getRepository(Admin).save({
    firstName: 'System',
    lastName: 'Administrator',
    email: 'admin@careconnect.com',
    password: await hashPassword('Admin@123'),
  });

  const [ana, mark] = await ds.getRepository(Doctor).save([
    {
      firstName: 'Ana',
      lastName: 'Reyes',
      specialization: 'Cardiology',
      email: 'ana.reyes@example.com',
      phoneNumber: '09171234567',
      password: await hashPassword('Doctor@123'),
    },
    {
      firstName: 'Mark',
      lastName: 'Santos',
      specialization: 'Pediatrics',
      email: 'mark.santos@example.com',
      phoneNumber: '09181234567',
      password: await hashPassword('Doctor@123'),
    },
  ]);

  const [juan, maria] = await ds.getRepository(Patient).save([
    {
      firstName: 'Juan',
      lastName: 'Danao',
      email: 'juan@example.com',
      phoneNumber: '09171234567',
      password: await hashPassword('Patient@123'),
    },
    {
      firstName: 'Maria',
      lastName: 'Mercedes',
      email: 'maria@example.com',
      phoneNumber: '09181234567',
      password: await hashPassword('Patient@123'),
    },
  ]);

  const [s1, s2] = await ds.getRepository(DoctorSchedule).save([
    { doctorId: ana.doctorId, scheduleDate: '2026-10-25', startTime: '09:00:00', endTime: '12:00:00', status: ScheduleStatus.UNAVAILABLE },
    { doctorId: mark.doctorId, scheduleDate: '2026-10-25', startTime: '13:00:00', endTime: '16:00:00', status: ScheduleStatus.UNAVAILABLE },
    { doctorId: ana.doctorId, scheduleDate: '2026-10-26', startTime: '09:00:00', endTime: '12:00:00', status: ScheduleStatus.AVAILABLE },
    { doctorId: mark.doctorId, scheduleDate: '2026-10-26', startTime: '13:00:00', endTime: '16:00:00', status: ScheduleStatus.AVAILABLE },
  ]);

  const [a1, a2] = await ds.getRepository(Appointment).save([
    {
      patientId: juan.patientId,
      doctorId: ana.doctorId,
      scheduleId: s1.scheduleId,
      appointmentDate: '2026-10-25',
      appointmentTime: '09:00:00',
      status: AppointmentStatus.PENDING,
      reason: 'Regular Consultation',
    },
    {
      patientId: maria.patientId,
      doctorId: mark.doctorId,
      scheduleId: s2.scheduleId,
      appointmentDate: '2026-10-25',
      appointmentTime: '13:00:00',
      status: AppointmentStatus.CONFIRMED,
      reason: 'Follow up',
    },
  ]);

  await ds.getRepository(Notification).save([
    {
      appointmentId: a1.appointmentId,
      patientId: juan.patientId,
      message: 'Your appointment is scheduled tomorrow.',
      notificationType: NotificationType.SMS,
      sentDate: new Date('2026-10-24T09:00:00Z'),
      status: NotificationStatus.SENT,
    },
    {
      appointmentId: a2.appointmentId,
      patientId: maria.patientId,
      message: 'Your appointment has been confirmed.',
      notificationType: NotificationType.SMS,
      sentDate: new Date('2026-10-24T10:00:00Z'),
      status: NotificationStatus.SENT,
    },
  ]);

  console.log('Seed complete. Demo accounts:');
  console.table([
    { role: 'admin', email: admin.email, password: 'Admin@123' },
    { role: 'doctor', email: ana.email, password: 'Doctor@123' },
    { role: 'doctor', email: mark.email, password: 'Doctor@123' },
    { role: 'patient', email: juan.email, password: 'Patient@123' },
    { role: 'patient', email: maria.email, password: 'Patient@123' },
  ]);
  await app.close();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
