CREATE DATABASE IF NOT EXISTS careconnect_db;
USE careconnect_db;


CREATE TABLE `admin` (
  `AdminID` int(11) NOT NULL AUTO_INCREMENT,
  `FirstName` varchar(50) NOT NULL,
  `LastName` varchar(50) NOT NULL,
  `Email` varchar(100) NOT NULL,
  `Password` varchar(255) NOT NULL,
  PRIMARY KEY (`AdminID`),
  UNIQUE KEY `IDX_426df095ae1dd4e9c9316eaac3` (`Email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ;
CREATE TABLE `patient` (
  `PatientID` int(11) NOT NULL AUTO_INCREMENT,
  `FirstName` varchar(50) NOT NULL,
  `LastName` varchar(50) NOT NULL,
  `Email` varchar(100) NOT NULL,
  `PhoneNumber` varchar(20) NOT NULL,
  `Password` varchar(255) NOT NULL,
  PRIMARY KEY (`PatientID`),
  UNIQUE KEY `IDX_add575367c1ba8180c36c1d1b6` (`Email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ;
CREATE TABLE `doctor` (
  `DoctorID` int(11) NOT NULL AUTO_INCREMENT,
  `FirstName` varchar(50) NOT NULL,
  `LastName` varchar(50) NOT NULL,
  `Specialization` varchar(100) NOT NULL,
  `Email` varchar(100) NOT NULL,
  `PhoneNumber` varchar(20) NOT NULL,
  `Password` varchar(255) NOT NULL,
  PRIMARY KEY (`DoctorID`),
  UNIQUE KEY `IDX_a1ec6f74e50dac7c2e97a09191` (`Email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ;
CREATE TABLE `doctor_schedule` (
  `ScheduleID` int(11) NOT NULL AUTO_INCREMENT,
  `DoctorID` int(11) NOT NULL,
  `ScheduleDate` date NOT NULL,
  `StartTime` time NOT NULL,
  `EndTime` time NOT NULL,
  `Status` varchar(20) NOT NULL DEFAULT 'Available',
  PRIMARY KEY (`ScheduleID`),
  UNIQUE KEY `UQ_doctor_schedule_slot` (`DoctorID`,`ScheduleDate`,`StartTime`),
  CONSTRAINT `FK_f87370d968de6357256b8ecc263` FOREIGN KEY (`DoctorID`) REFERENCES `doctor` (`DoctorID`) ON DELETE CASCADE ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ;
CREATE TABLE `appointment` (
  `AppointmentID` int(11) NOT NULL AUTO_INCREMENT,
  `PatientID` int(11) NOT NULL,
  `DoctorID` int(11) NOT NULL,
  `ScheduleID` int(11) NOT NULL,
  `AppointmentDate` date NOT NULL,
  `AppointmentTime` time NOT NULL,
  `Status` varchar(20) NOT NULL DEFAULT 'Pending',
  `Reason` varchar(255) NOT NULL,
  PRIMARY KEY (`AppointmentID`),
  KEY `FK_ceecfef69946ee73e9be2ee9e22` (`PatientID`),
  KEY `FK_3db3819957e76183b62f1543838` (`DoctorID`),
  KEY `FK_bf755a77f913d2f469244b62036` (`ScheduleID`),
  CONSTRAINT `FK_3db3819957e76183b62f1543838` FOREIGN KEY (`DoctorID`) REFERENCES `doctor` (`DoctorID`) ON UPDATE NO ACTION,
  CONSTRAINT `FK_bf755a77f913d2f469244b62036` FOREIGN KEY (`ScheduleID`) REFERENCES `doctor_schedule` (`ScheduleID`) ON UPDATE NO ACTION,
  CONSTRAINT `FK_ceecfef69946ee73e9be2ee9e22` FOREIGN KEY (`PatientID`) REFERENCES `patient` (`PatientID`) ON DELETE CASCADE ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ;
CREATE TABLE `notification` (
  `NotificationID` int(11) NOT NULL AUTO_INCREMENT,
  `AppointmentID` int(11) NOT NULL,
  `PatientID` int(11) NOT NULL,
  `Message` varchar(255) NOT NULL,
  `NotificationType` varchar(20) NOT NULL,
  `SentDate` datetime NOT NULL DEFAULT current_timestamp(),
  `Status` varchar(20) NOT NULL,
  PRIMARY KEY (`NotificationID`),
  KEY `FK_ab3456a35e9a4f5fff0788d4b71` (`AppointmentID`),
  KEY `FK_598c5f3498274c54624b5859b23` (`PatientID`),
  CONSTRAINT `FK_598c5f3498274c54624b5859b23` FOREIGN KEY (`PatientID`) REFERENCES `patient` (`PatientID`) ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT `FK_ab3456a35e9a4f5fff0788d4b71` FOREIGN KEY (`AppointmentID`) REFERENCES `appointment` (`AppointmentID`) ON DELETE CASCADE ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ;


