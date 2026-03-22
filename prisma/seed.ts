import * as bcrypt from 'bcrypt';
import {
  AppointmentStatus,
  AppointmentType,
  PrismaClient,
  Role
} from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash('Admin@123', 10);
  const doctorPassword = await bcrypt.hash('Doctor@123', 10);
  const patientPassword = await bcrypt.hash('Patient@123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@sghss.com' },
    update: {},
    create: {
      name: 'System Admin',
      email: 'admin@sghss.com',
      password: adminPassword,
      role: Role.ADMIN
    }
  });

  const doctorUser = await prisma.user.upsert({
    where: { email: 'doctor@sghss.com' },
    update: {},
    create: {
      name: 'Dr. Gregory House',
      email: 'doctor@sghss.com',
      password: doctorPassword,
      role: Role.DOCTOR
    }
  });

  const doctor = await prisma.doctor.upsert({
    where: { userId: doctorUser.id },
    update: {
      crm: 'CRM-SP-1001',
      specialty: 'Diagnostic Medicine'
    },
    create: {
      userId: doctorUser.id,
      crm: 'CRM-SP-1001',
      specialty: 'Diagnostic Medicine'
    }
  });

  const patientUser = await prisma.user.upsert({
    where: { email: 'patient@sghss.com' },
    update: {},
    create: {
      name: 'John Doe',
      email: 'patient@sghss.com',
      password: patientPassword,
      role: Role.PATIENT
    }
  });

  const patient = await prisma.patient.upsert({
    where: { userId: patientUser.id },
    update: {
      cpf: '12345678900',
      birthDate: new Date('1990-01-10T00:00:00.000Z'),
      phone: '+55 11 99999-1111',
      address: 'Avenida Paulista, 1000 - Sao Paulo/SP'
    },
    create: {
      userId: patientUser.id,
      cpf: '12345678900',
      birthDate: new Date('1990-01-10T00:00:00.000Z'),
      phone: '+55 11 99999-1111',
      address: 'Avenida Paulista, 1000 - Sao Paulo/SP'
    }
  });

  const existingAppointment = await prisma.appointment.findFirst({
    where: {
      patientId: patient.id,
      doctorId: doctor.id,
      date: new Date('2026-03-20T13:00:00.000Z')
    }
  });

  if (!existingAppointment) {
    await prisma.appointment.create({
      data: {
        patientId: patient.id,
        doctorId: doctor.id,
        date: new Date('2026-03-20T13:00:00.000Z'),
        status: AppointmentStatus.SCHEDULED,
        type: AppointmentType.PRESENTIAL
      }
    });
  }

  console.log('Seed completed:', {
    adminId: admin.id,
    doctorId: doctor.id,
    patientId: patient.id
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
