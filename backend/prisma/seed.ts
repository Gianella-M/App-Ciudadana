import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Create catalog entries
  console.log('📚 Creating catalog entries...');

  // Fossil Types
  const fossilTypes = [
    { name: 'Molusco', description: 'Restos de moluscos' },
    { name: 'Vegetal', description: 'Restos vegetales' },
    { name: 'Vertebrado', description: 'Restos de vertebrados' },
    { name: 'Invertebrado', description: 'Restos de invertebrados' },
    { name: 'Otro', description: 'Otros tipos de fósiles' },
    { name: 'Desconocido', description: 'Tipo de fósil desconocido' },
  ];

  for (const type of fossilTypes) {
    await prisma.fossilTypeModel.upsert({
      where: { name: type.name },
      update: {},
      create: type,
    });
  }

  // Material Types
  const materialTypes = [
    { name: 'Caliza', description: 'Roca caliza' },
    { name: 'Arcilla', description: 'Arcilla' },
    { name: 'Sílice', description: 'Sílice' },
    { name: 'Hueso', description: 'Hueso' },
    { name: 'Madera', description: 'Madera' },
    { name: 'Otro', description: 'Otros materiales' },
  ];

  for (const type of materialTypes) {
    await prisma.materialTypeModel.upsert({
      where: { name: type.name },
      update: {},
      create: type,
    });
  }

  // Place Types
  const placeTypes = [
    { name: 'Edificio', description: 'Edificio' },
    { name: 'Parque', description: 'Parque' },
    { name: 'Calle', description: 'Calle' },
    { name: 'Plaza', description: 'Plaza' },
    { name: 'Construcción', description: 'Construcción' },
    { name: 'Otro', description: 'Otros lugares' },
  ];

  for (const type of placeTypes) {
    await prisma.placeTypeModel.upsert({
      where: { name: type.name },
      update: {},
      create: type,
    });
  }

  // Building Relations
  const buildingRelations = [
    { name: 'Propietario', description: 'Es propietario del edificio' },
    { name: 'Inquilino', description: 'Es inquilino del edificio' },
    { name: 'Vecino', description: 'Es vecino del edificio' },
    { name: 'Transeúnte', description: 'Es transeúnte' },
    { name: 'Otro', description: 'Otra relación' },
  ];

  for (const relation of buildingRelations) {
    await prisma.buildingRelationModel.upsert({
      where: { name: relation.name },
      update: {},
      create: relation,
    });
  }

  // Test users and sample fossils are OPT-IN: they are created with a
  // publicly known password, so they must never be seeded implicitly
  // (e.g. into the pilot/production database). Set SEED_TEST_DATA=true
  // to include them in a development database.
  if (process.env.SEED_TEST_DATA !== 'true') {
    console.log(
      '⏭️  Skipping test users and fossils (set SEED_TEST_DATA=true to include them).',
    );
    return;
  }

  // Hash passwords
  const password = await bcrypt.hash('password123', 10);

  // Get catalog IDs for fossil creation
  const fossilTypeMolusco = await prisma.fossilTypeModel.findUnique({ where: { name: 'Molusco' } });
  const fossilTypeVegetal = await prisma.fossilTypeModel.findUnique({ where: { name: 'Vegetal' } });
  const fossilTypeVertebrado = await prisma.fossilTypeModel.findUnique({ where: { name: 'Vertebrado' } });
  const fossilTypeInvertebrado = await prisma.fossilTypeModel.findUnique({ where: { name: 'Invertebrado' } });
  const fossilTypeOtro = await prisma.fossilTypeModel.findUnique({ where: { name: 'Otro' } });
  const fossilTypeDesconocido = await prisma.fossilTypeModel.findUnique({ where: { name: 'Desconocido' } });

  const materialTypeCaliza = await prisma.materialTypeModel.findUnique({ where: { name: 'Caliza' } });
  const materialTypeArcilla = await prisma.materialTypeModel.findUnique({ where: { name: 'Arcilla' } });
  const materialTypeHueso = await prisma.materialTypeModel.findUnique({ where: { name: 'Hueso' } });
  const materialTypeSilice = await prisma.materialTypeModel.findUnique({ where: { name: 'Sílice' } });
  const materialTypeOtro = await prisma.materialTypeModel.findUnique({ where: { name: 'Otro' } });

  const placeTypeEdificio = await prisma.placeTypeModel.findUnique({ where: { name: 'Edificio' } });
  const placeTypePlaza = await prisma.placeTypeModel.findUnique({ where: { name: 'Plaza' } });
  const placeTypeConstruccion = await prisma.placeTypeModel.findUnique({ where: { name: 'Construcción' } });
  const placeTypeCalle = await prisma.placeTypeModel.findUnique({ where: { name: 'Calle' } });
  const placeTypeParque = await prisma.placeTypeModel.findUnique({ where: { name: 'Parque' } });

  const buildingRelationPropietario = await prisma.buildingRelationModel.findUnique({ where: { name: 'Propietario' } });
  const buildingRelationInquilino = await prisma.buildingRelationModel.findUnique({ where: { name: 'Inquilino' } });
  const buildingRelationVecino = await prisma.buildingRelationModel.findUnique({ where: { name: 'Vecino' } });
  const buildingRelationTranseunte = await prisma.buildingRelationModel.findUnique({ where: { name: 'Transeúnte' } });
  const buildingRelationOtro = await prisma.buildingRelationModel.findUnique({ where: { name: 'Otro' } });

  // Create users
  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@fosiles.com' },
    update: {},
    create: {
      email: 'admin@fosiles.com',
      password,
      firstName: 'Super',
      lastName: 'Admin',
      role: 'SUPER_ADMIN',
    },
  } as any);

  const expert = await prisma.user.upsert({
    where: { email: 'experto@fosiles.com' },
    update: {},
    create: {
      email: 'experto@fosiles.com',
      password,
      firstName: 'Dr.',
      lastName: 'Experto',
      role: 'EXPERTO',
    },
  } as any);

  const operator = await prisma.user.upsert({
    where: { email: 'operador@fosiles.com' },
    update: {},
    create: {
      email: 'operador@fosiles.com',
      password,
      firstName: 'Operador',
      lastName: 'Sistema',
      role: 'OPERADOR',
    },
  } as any);

  const citizen = await prisma.user.upsert({
    where: { email: 'ciudadano@fosiles.com' },
    update: {},
    create: {
      email: 'ciudadano@fosiles.com',
      password,
      firstName: 'Juan',
      lastName: 'Ciudadano',
      role: 'CIUDADANO',
    },
  } as any);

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
      fossilTypeId: fossilTypeMolusco?.id,
      materialTypeId: materialTypeCaliza?.id,
      placeTypeId: placeTypeEdificio?.id,
      buildingRelationId: buildingRelationTranseunte?.id,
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
      fossilTypeId: fossilTypeVegetal?.id,
      materialTypeId: materialTypeArcilla?.id,
      placeTypeId: placeTypePlaza?.id,
      buildingRelationId: buildingRelationVecino?.id,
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
      fossilTypeId: fossilTypeVertebrado?.id,
      materialTypeId: materialTypeHueso?.id,
      placeTypeId: placeTypeConstruccion?.id,
      buildingRelationId: buildingRelationOtro?.id,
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
      fossilTypeId: fossilTypeInvertebrado?.id,
      materialTypeId: materialTypeSilice?.id,
      placeTypeId: placeTypeCalle?.id,
      buildingRelationId: buildingRelationPropietario?.id,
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
      fossilTypeId: fossilTypeDesconocido?.id,
      materialTypeId: materialTypeOtro?.id,
      placeTypeId: placeTypeParque?.id,
      buildingRelationId: buildingRelationTranseunte?.id,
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
      fossilTypeId: fossilTypeOtro?.id,
      materialTypeId: materialTypeOtro?.id,
      placeTypeId: placeTypeCalle?.id,
      buildingRelationId: buildingRelationVecino?.id,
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
