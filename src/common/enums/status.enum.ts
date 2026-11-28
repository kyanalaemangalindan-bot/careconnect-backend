export enum ScheduleStatus {
  AVAILABLE = 'Available',
  UNAVAILABLE = 'Unavailable',
}

export enum AppointmentStatus {
  PENDING = 'Pending',
  CONFIRMED = 'Confirmed',
  COMPLETED = 'Completed',
  CANCELLED = 'Cancelled',
}

export enum NotificationType {
  SMS = 'SMS',
  EMAIL = 'Email',
}

export enum NotificationStatus {
  SENT = 'Sent',
  FAILED = 'Failed',
}
