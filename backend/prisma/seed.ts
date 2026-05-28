import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Hash passwords
  const password = await bcrypt.hash('password123', 10);

  // Create users
  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@fosiles.com' },
    update: {},
    create: {
      email: 'admin@fosiles.com',
      password,
      name: 'Super Admin',
      role: 'SUPER_ADMIN',
    },
  });

  const expert = await prisma.user.upsert({
    where: { email: 'experto@fosiles.com' },
    update: {},
    create: {
      email: 'experto@fosiles.com',
      password,
      name: 'Dr. Experto',
      role: 'EXPERTO',
    },
  });

  const operator = await prisma.user.upsert({
    where: { email: 'operador@fosiles.com' },
    update: {},
    create: {
      email: 'operador@fosiles.com',
      password,
      name: 'Operador Sistema',
      role: 'OPERADOR',
    },
  });

  const citizen = await prisma.user.upsert({
    where: { email: 'ciudadano@fosiles.com' },
    update: {},
    create: {
      email: 'ciudadano@fosiles.com',
      password,
      name: 'Juan Ciudadano',
      role: 'CIUDADANO',
    },
  });

  // Create test fossils
  console.log('🦕 Creating test fossils...');

  // Approved fossils (for map and public view)
  await prisma.fossilRecord.create({
    data: {
      id: 'fossil-1',
      userId: citizen.id,
      title: 'Molusco fósil en fachada colonial',
      description: 'Impresionante molusco incrustado en la fachada de un edificio histórico del centro de la ciudad.',
      contact: 'ciudadano@fosiles.com',
      ageRange: 'AGE_18_30',
      placeType: 'EDIFICIO',
      buildingRelation: 'TRANSEUNTE',
      fossilType: 'MOLUSCO',
      materialType: 'CALIZA',
      latitude: -27.4692,
      longitude: -58.8306,
      address: 'Av. 3 de Abril 1234, Corrientes',
      city: 'Corrientes',
      province: 'Corrientes',
      internetConsultation: true,
      consultedSite: 'Museo de Ciencias Naturales',
      comments: 'El fósil está bien conservado y visible desde la calle.',
      consent: true,
      status: 'APROBADO',
    },
  } as any).catch(() => {}); // Ignore if already exists

  await prisma.fossilRecord.create({
    data: {
      id: 'fossil-2',
      userId: citizen.id,
      title: 'Impresión vegetal en piedra',
      description: 'Huellas de plantas fosilizadas en un bloque de piedra en la plaza principal.',
      contact: 'ciudadano@fosiles.com',
      ageRange: 'UNDER_18',
      placeType: 'PLAZA',
      buildingRelation: 'VECINO',
      fossilType: 'VEGETAL',
      materialType: 'ARCILLA',
      latitude: -27.4700,
      longitude: -58.8320,
      address: 'Plaza Juan de Vera, Corrientes',
      city: 'Corrientes',
      province: 'Corrientes',
      internetConsultation: false,
      comments: 'Se puede observar claramente las venas de las hojas.',
      consent: true,
      status: 'APROBADO',
    },
  } as any).catch(() => {}); // Ignore if already exists

  await prisma.fossilRecord.create({
    data: {
      id: 'fossil-3',
      userId: citizen.id,
      title: 'Vertebrado en construcción',
      description: 'Restos de vertebrado encontrado durante excavaciones para un nuevo edificio.',
      contact: 'ciudadano@fosiles.com',
      ageRange: 'AGE_18_30',
      placeType: 'CONSTRUCCION',
      buildingRelation: 'OTRO',
      fossilType: 'VERTEBRADO',
      materialType: 'HUESO',
      latitude: -27.4680,
      longitude: -58.8290,
      address: 'Calle San Martín 567, Corrientes',
      city: 'Corrientes',
      province: 'Corrientes',
      internetConsultation: true,
      consultedSite: 'Universidad Nacional del Nordeste',
      comments: 'Fósil parcialmente conservado, requiere análisis experto.',
      consent: true,
      status: 'APROBADO',
    },
  } as any).catch(() => {}); // Ignore if already exists

  // Pending fossils (for expert dashboard)
  await prisma.fossilRecord.create({
    data: {
      id: 'fossil-4',
      userId: citizen.id,
      title: 'Posible invertebrado en acera',
      description: 'Estructura que parece ser un invertebrado en la acera de mi casa.',
      contact: 'ciudadano@fosiles.com',
      ageRange: 'UNDER_18',
      placeType: 'CALLE',
      buildingRelation: 'PROPIETARIO',
      fossilType: 'INVERTEBRADO',
      materialType: 'SILICE',
      latitude: -27.4710,
      longitude: -58.8310,
      address: 'Calle Belgrano 890, Corrientes',
      city: 'Corrientes',
      province: 'Corrientes',
      internetConsultation: false,
      comments: 'Necesito confirmación experta sobre qué tipo de fósil es.',
      consent: true,
      status: 'PENDIENTE',
    },
  } as any).catch(() => {}); // Ignore if already exists

  await prisma.fossilRecord.create({
    data: {
      id: 'fossil-5',
      userId: citizen.id,
      title: 'Material desconocido en parque',
      description: 'Material rocoso con marcas extrañas en el parque de la ciudad.',
      contact: 'ciudadano@fosiles.com',
      ageRange: 'AGE_18_30',
      placeType: 'PARQUE',
      buildingRelation: 'TRANSEUNTE',
      fossilType: 'DESCONOCIDO',
      materialType: 'OTRO',
      latitude: -27.4720,
      longitude: -58.8330,
      address: 'Parque Mitre, Corrientes',
      city: 'Corrientes',
      province: 'Corrientes',
      internetConsultation: true,
      consultedSite: 'Foro de paleontología amateur',
      comments: 'Parece ser un fósil pero no estoy seguro.',
      consent: true,
      status: 'PENDIENTE',
    },
  } as any).catch(() => {}); // Ignore if already exists

  // Rejected fossil (for expert dashboard)
  await prisma.fossilRecord.create({
    data: {
      id: 'fossil-6',
      userId: citizen.id,
      title: 'Piedra con marcas',
      description: 'Piedra que pensé que era un fósil pero resultó ser solo erosión natural.',
      contact: 'ciudadano@fosiles.com',
      ageRange: 'UNDER_18',
      placeType: 'CALLE',
      buildingRelation: 'VECINO',
      fossilType: 'OTRO',
      materialType: 'OTRO',
      latitude: -27.4730,
      longitude: -58.8340,
      address: 'Av. Costanera 123, Corrientes',
      city: 'Corrientes',
      province: 'Corrientes',
      internetConsultation: false,
      comments: 'Ya fue rechazado por experto.',
      consent: true,
      status: 'RECHAZADO',
    },
  } as any).catch(() => {}); // Ignore if already exists

  console.log('✅ Seed completed successfully!');
  console.log('📧 Test users created:');
  console.log('   - admin@fosiles.com / password123 (SUPER_ADMIN)');
  console.log('   - experto@fosiles.com / password123 (EXPERTO)');
  console.log('   - operador@fosiles.com / password123 (OPERADOR)');
  console.log('   - ciudadano@fosiles.com / password123 (CIUDADANO)');
  console.log('🦕 Test fossils created:');
  console.log('   - 3 Approved fossils (visible in map and public view)');
  console.log('   - 2 Pending fossils (for expert validation)');
  console.log('   - 1 Rejected fossil (for expert dashboard)');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
