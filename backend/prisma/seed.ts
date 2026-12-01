import { PrismaClient } from '@prisma/client';
import {
  AreaOperativa,
  NivelComplejidad,
  TIPOS_ACTIVIDAD_POR_AREA,
} from '../src/config/domain-catalog';
import { LocalFallbackEngine } from '../src/modules/predictions/local-fallback.engine';

const prisma = new PrismaClient();
const fallbackEngine = new LocalFallbackEngine();

async function main() {
  console.log('Iniciando seed de datos sintéticos para J&S Periféricos S.A.C....');

  // 1. Áreas operativas canónicas
  const areasData: Array<{ nombre: AreaOperativa; descripcion: string }> = [
    {
      nombre: 'Desarrollo',
      descripcion:
        'Implementación de componentes web, APIs REST, autenticación y persistencia PostgreSQL.',
    },
    {
      nombre: 'Diseño gráfico',
      descripcion:
        'Diseño de identidad visual, piezas gráficas para campañas y catálogos corporativos.',
    },
    {
      nombre: 'UI/UX',
      descripcion:
        'Prototipado interactivo en Figma, diseño de dashboards y arquitectura de flujos de usuario.',
    },
    {
      nombre: 'Análisis y calidad',
      descripcion:
        'Pruebas funcionales, validación de APIs REST, trazabilidad y documentación técnica.',
    },
  ];

  const areaMap = new Map<string, string>();
  for (const a of areasData) {
    const record = await prisma.area.upsert({
      where: { nombre: a.nombre },
      update: {
        descripcion: a.descripcion,
        tiposActividad: [...TIPOS_ACTIVIDAD_POR_AREA[a.nombre]],
      },
      create: {
        nombre: a.nombre,
        descripcion: a.descripcion,
        tiposActividad: [...TIPOS_ACTIVIDAD_POR_AREA[a.nombre]],
      },
    });
    areaMap.set(a.nombre, record.id);
  }

  // 2. Proyectos internos / académicos
  const proyectosData = [
    {
      codigo: 'PRJ-01',
      nombre: 'Portal E-Commerce de Periféricos',
      descripcion:
        'Plataforma web de catálogo y cotización de periféricos y accesorios de cómputo.',
      estado: 'Activo',
    },
    {
      codigo: 'PRJ-02',
      nombre: 'Sistema de Gestión Predictiva IA',
      descripcion:
        'Prototipo de planificación temprana con Azure ML y Microsoft Foundry.',
      estado: 'Activo',
    },
    {
      codigo: 'PRJ-03',
      nombre: 'Campaña Corporativa Q2 — Línea Gamer',
      descripcion:
        'Renovación visual y piezas digitales para lanzamientos de periféricos.',
      estado: 'Activo',
    },
    {
      codigo: 'PRJ-04',
      nombre: 'Mesa de Ayuda y Garantías',
      descripcion:
        'Módulo de seguimiento técnico y aseguramiento de calidad postventa.',
      estado: 'Activo',
    },
  ];

  const proyectoMap = new Map<string, string>();
  for (const p of proyectosData) {
    const record = await prisma.proyecto.upsert({
      where: { codigo: p.codigo },
      update: { nombre: p.nombre, descripcion: p.descripcion, estado: p.estado },
      create: p,
    });
    proyectoMap.set(p.codigo, record.id);
  }

  // 3. Directorio completo de 16 practicantes (4 por área) con IDs SENATI de 7 dígitos + GitHub
  const practicantesData: Array<{
    codigo: string;
    nombre: string;
    cicloAcademico: string;
    githubUser: string;
    area: AreaOperativa;
  }> = [
    // Desarrollo (4)
    {
      codigo: '1315586',
      nombre: 'Gago Anaya',
      cicloAcademico: '6.º ciclo',
      githubUser: '@gagoanaya03',
      area: 'Desarrollo',
    },
    {
      codigo: '1318420',
      nombre: 'Valeria Paredes (Simulado)',
      cicloAcademico: '5.º ciclo',
      githubUser: '@vparedes-dev',
      area: 'Desarrollo',
    },
    {
      codigo: '1322108',
      nombre: 'Rodrigo Huamán (Simulado)',
      cicloAcademico: '6.º ciclo',
      githubUser: '@rhuaman-code',
      area: 'Desarrollo',
    },
    {
      codigo: '1326490',
      nombre: 'Mateo Salazar (Simulado)',
      cicloAcademico: '4.º ciclo',
      githubUser: '@msalazar-jr',
      area: 'Desarrollo',
    },
    // Diseño gráfico (4)
    {
      codigo: '1321094',
      nombre: 'Camila Rojas (Simulado)',
      cicloAcademico: '5.º ciclo',
      githubUser: '@crojas-design',
      area: 'Diseño gráfico',
    },
    {
      codigo: '1324715',
      nombre: 'Diego Mendoza (Simulado)',
      cicloAcademico: '4.º ciclo',
      githubUser: '@dmendoza-art',
      area: 'Diseño gráfico',
    },
    {
      codigo: '1319302',
      nombre: 'Gabriela Chávez (Simulado)',
      cicloAcademico: '6.º ciclo',
      githubUser: '@gchavez-brand',
      area: 'Diseño gráfico',
    },
    {
      codigo: '1327514',
      nombre: 'Renzo Castillo (Simulado)',
      cicloAcademico: '5.º ciclo',
      githubUser: '@rcastillo-gfx',
      area: 'Diseño gráfico',
    },
    // UI/UX (4)
    {
      codigo: '1316309',
      nombre: 'Sofía Vargas (Simulado)',
      cicloAcademico: '6.º ciclo',
      githubUser: '@svargas-ux',
      area: 'UI/UX',
    },
    {
      codigo: '1320581',
      nombre: 'Lucas Herrera (Simulado)',
      cicloAcademico: '5.º ciclo',
      githubUser: '@lherrera-ui',
      area: 'UI/UX',
    },
    {
      codigo: '1323876',
      nombre: 'Natalia Ramos (Simulado)',
      cicloAcademico: '6.º ciclo',
      githubUser: '@nramos-proto',
      area: 'UI/UX',
    },
    {
      codigo: '1328149',
      nombre: 'Joaquín Morales (Simulado)',
      cicloAcademico: '4.º ciclo',
      githubUser: '@jmorales-ux',
      area: 'UI/UX',
    },
    // Análisis y calidad (4)
    {
      codigo: '1317942',
      nombre: 'Andrea Castro (Simulado)',
      cicloAcademico: '6.º ciclo',
      githubUser: '@acastro-qa',
      area: 'Análisis y calidad',
    },
    {
      codigo: '1325863',
      nombre: 'Sebastián Flores (Simulado)',
      cicloAcademico: '4.º ciclo',
      githubUser: '@sflores-test',
      area: 'Análisis y calidad',
    },
    {
      codigo: '1319855',
      nombre: 'Fernanda Torres (Simulado)',
      cicloAcademico: '5.º ciclo',
      githubUser: '@ftorres-qa',
      area: 'Análisis y calidad',
    },
    {
      codigo: '1329031',
      nombre: 'Alonso Villanueva (Simulado)',
      cicloAcademico: '5.º ciclo',
      githubUser: '@avillanueva-data',
      area: 'Análisis y calidad',
    },
  ];

  const practicanteMap = new Map<string, string>();
  for (const pr of practicantesData) {
    const record = await prisma.practicante.upsert({
      where: { codigo: pr.codigo },
      update: {
        nombre: pr.nombre,
        cicloAcademico: pr.cicloAcademico,
        githubUser: pr.githubUser,
        areaId: areaMap.get(pr.area)!,
      },
      create: {
        codigo: pr.codigo,
        nombre: pr.nombre,
        cicloAcademico: pr.cicloAcademico,
        githubUser: pr.githubUser,
        areaId: areaMap.get(pr.area)!,
      },
    });
    practicanteMap.set(pr.codigo, record.id);
  }

  // 4. Actividades sintéticas congeladas al instante de asignación
  // Incluye casos contrastantes: alto esfuerzo / bajo riesgo y bajo esfuerzo / alto riesgo
  const actividadesSeed: Array<{
    codigo: string;
    titulo: string;
    proyectoCodigo: string;
    practicanteCodigo: string;
    estado: string;
    area: AreaOperativa;
    tipo_actividad: string;
    complejidad: NivelComplejidad;
    esfuerzo_estimado_horas: number;
    plazo_horas: number;
    carga_trabajo_horas: number;
    disponibilidad_horas_dia: number;
    dependencias_pendientes: number;
  }> = [
    {
      codigo: 'ACT-101',
      titulo: 'Integración de API REST de inventario en tiempo real',
      proyectoCodigo: 'PRJ-01',
      practicanteCodigo: '1315586',
      estado: 'En progreso',
      area: 'Desarrollo',
      tipo_actividad: 'Integración de API REST',
      complejidad: 'Alta',
      esfuerzo_estimado_horas: 14,
      plazo_horas: 16,
      carga_trabajo_horas: 14,
      disponibilidad_horas_dia: 4,
      dependencias_pendientes: 2,
    },
    {
      codigo: 'ACT-102',
      titulo: 'Diseñar prototipo interactivo de inicio de sesión',
      proyectoCodigo: 'PRJ-02',
      practicanteCodigo: '1316309',
      estado: 'Pendiente',
      area: 'UI/UX',
      tipo_actividad: 'Prototipado en Figma',
      complejidad: 'Media',
      esfuerzo_estimado_horas: 8,
      plazo_horas: 18,
      carga_trabajo_horas: 2,
      disponibilidad_horas_dia: 6,
      dependencias_pendientes: 0,
    },
    {
      codigo: 'ACT-103',
      titulo: 'Diseño de arquitectura y entidades PostgreSQL de pedidos',
      proyectoCodigo: 'PRJ-01',
      practicanteCodigo: '1318420',
      estado: 'En progreso',
      area: 'Desarrollo',
      tipo_actividad: 'Diseño de entidades PostgreSQL',
      complejidad: 'Alta',
      // Caso contrastante: ALTO esfuerzo, BAJO riesgo (plazo amplio, alta disponibilidad, sin bloqueos)
      esfuerzo_estimado_horas: 24,
      plazo_horas: 48,
      carga_trabajo_horas: 0,
      disponibilidad_horas_dia: 8,
      dependencias_pendientes: 0,
    },
    {
      codigo: 'ACT-104',
      titulo: 'Pruebas funcionales de carrito de compras',
      proyectoCodigo: 'PRJ-01',
      practicanteCodigo: '1317942',
      estado: 'Pendiente',
      area: 'Análisis y calidad',
      tipo_actividad: 'Pruebas funcionales',
      complejidad: 'Baja',
      // Caso contrastante: BAJO esfuerzo, ALTO riesgo (carga simultánea alta, dependencias, baja disponibilidad)
      esfuerzo_estimado_horas: 5,
      plazo_horas: 10,
      carga_trabajo_horas: 16,
      disponibilidad_horas_dia: 3,
      dependencias_pendientes: 2,
    },
    {
      codigo: 'ACT-105',
      titulo: 'Catálogo digital de periféricos mecánicos Q2',
      proyectoCodigo: 'PRJ-03',
      practicanteCodigo: '1321094',
      estado: 'En revisión',
      area: 'Diseño gráfico',
      tipo_actividad: 'Catálogo digital de periféricos',
      complejidad: 'Media',
      esfuerzo_estimado_horas: 10,
      plazo_horas: 20,
      carga_trabajo_horas: 4,
      disponibilidad_horas_dia: 6,
      dependencias_pendientes: 0,
    },
    {
      codigo: 'ACT-106',
      titulo: 'Implementación de autenticación JWT con refresco seguro',
      proyectoCodigo: 'PRJ-02',
      practicanteCodigo: '1315586',
      estado: 'Pendiente',
      area: 'Desarrollo',
      tipo_actividad: 'Autenticación JWT',
      complejidad: 'Alta',
      esfuerzo_estimado_horas: 16,
      plazo_horas: 18,
      carga_trabajo_horas: 12,
      disponibilidad_horas_dia: 5,
      dependencias_pendientes: 3,
    },
    {
      codigo: 'ACT-107',
      titulo: 'Diseño de dashboard operativo de métricas predictivas',
      proyectoCodigo: 'PRJ-02',
      practicanteCodigo: '1320581',
      estado: 'En progreso',
      area: 'UI/UX',
      tipo_actividad: 'Diseño de dashboard',
      complejidad: 'Alta',
      esfuerzo_estimado_horas: 12,
      plazo_horas: 14,
      carga_trabajo_horas: 10,
      disponibilidad_horas_dia: 4,
      dependencias_pendientes: 1,
    },
    {
      codigo: 'ACT-108',
      titulo: 'Piezas gráficas para campaña de lanzamiento de teclados',
      proyectoCodigo: 'PRJ-03',
      practicanteCodigo: '1324715',
      estado: 'Pendiente',
      area: 'Diseño gráfico',
      tipo_actividad: 'Piezas gráficas para campaña',
      complejidad: 'Baja',
      esfuerzo_estimado_horas: 6,
      plazo_horas: 16,
      carga_trabajo_horas: 2,
      disponibilidad_horas_dia: 6,
      dependencias_pendientes: 0,
    },
    {
      codigo: 'ACT-109',
      titulo: 'Pruebas de API REST para módulo de garantías',
      proyectoCodigo: 'PRJ-04',
      practicanteCodigo: '1325863',
      estado: 'En progreso',
      area: 'Análisis y calidad',
      tipo_actividad: 'Pruebas de API',
      complejidad: 'Media',
      esfuerzo_estimado_horas: 9,
      plazo_horas: 12,
      carga_trabajo_horas: 11,
      disponibilidad_horas_dia: 4,
      dependencias_pendientes: 2,
    },
    {
      codigo: 'ACT-110',
      titulo: 'Documentación técnica de contrato OpenAPI y validaciones',
      proyectoCodigo: 'PRJ-02',
      practicanteCodigo: '1317942',
      estado: 'Aceptada',
      area: 'Análisis y calidad',
      tipo_actividad: 'Documentación técnica',
      complejidad: 'Baja',
      esfuerzo_estimado_horas: 7,
      plazo_horas: 20,
      carga_trabajo_horas: 0,
      disponibilidad_horas_dia: 7,
      dependencias_pendientes: 0,
    },
    {
      codigo: 'ACT-112',
      titulo: 'Implementación de endpoints de consulta de stock por sucursal',
      proyectoCodigo: 'PRJ-01',
      practicanteCodigo: '1322108',
      estado: 'En progreso',
      area: 'Desarrollo',
      tipo_actividad: 'Integración de API REST',
      complejidad: 'Media',
      esfuerzo_estimado_horas: 12,
      plazo_horas: 16,
      carga_trabajo_horas: 2,
      disponibilidad_horas_dia: 6,
      dependencias_pendientes: 0,
    },
    {
      codigo: 'ACT-113',
      titulo: 'Maquetación responsiva de tarjetas de catálogo gamer',
      proyectoCodigo: 'PRJ-01',
      practicanteCodigo: '1326490',
      estado: 'Pendiente',
      area: 'Desarrollo',
      tipo_actividad: 'Desarrollo de componentes React',
      complejidad: 'Alta',
      esfuerzo_estimado_horas: 10,
      plazo_horas: 12,
      carga_trabajo_horas: 12,
      disponibilidad_horas_dia: 4,
      dependencias_pendientes: 1,
    },
    {
      codigo: 'ACT-114',
      titulo: 'Guía de estilo visual y paleta corporativa Q2',
      proyectoCodigo: 'PRJ-03',
      practicanteCodigo: '1319302',
      estado: 'En progreso',
      area: 'Diseño gráfico',
      tipo_actividad: 'Manual de marca y plantillas',
      complejidad: 'Media',
      esfuerzo_estimado_horas: 10,
      plazo_horas: 14,
      carga_trabajo_horas: 1,
      disponibilidad_horas_dia: 6,
      dependencias_pendientes: 0,
    },
    {
      codigo: 'ACT-115',
      titulo: 'Kit de banners promocionales para lanzamiento de teclados mecánicos',
      proyectoCodigo: 'PRJ-03',
      practicanteCodigo: '1327514',
      estado: 'Pendiente',
      area: 'Diseño gráfico',
      tipo_actividad: 'Piezas gráficas para campaña',
      complejidad: 'Media',
      esfuerzo_estimado_horas: 11,
      plazo_horas: 15,
      carga_trabajo_horas: 8,
      disponibilidad_horas_dia: 5,
      dependencias_pendientes: 1,
    },
    {
      codigo: 'ACT-116',
      titulo: 'Biblioteca de componentes reutilizables en Figma para soporte técnico',
      proyectoCodigo: 'PRJ-04',
      practicanteCodigo: '1323876',
      estado: 'En progreso',
      area: 'UI/UX',
      tipo_actividad: 'Sistema de diseño y componentes',
      complejidad: 'Media',
      esfuerzo_estimado_horas: 14,
      plazo_horas: 18,
      carga_trabajo_horas: 2,
      disponibilidad_horas_dia: 6,
      dependencias_pendientes: 0,
    },
    {
      codigo: 'ACT-117',
      titulo: 'Wireframes del flujo de registro de garantías RMA',
      proyectoCodigo: 'PRJ-04',
      practicanteCodigo: '1328149',
      estado: 'Pendiente',
      area: 'UI/UX',
      tipo_actividad: 'Flujos de experiencia de usuario',
      complejidad: 'Alta',
      esfuerzo_estimado_horas: 8,
      plazo_horas: 10,
      carga_trabajo_horas: 10,
      disponibilidad_horas_dia: 4,
      dependencias_pendientes: 1,
    },
    {
      codigo: 'ACT-118',
      titulo: 'Plan de pruebas funcionales del módulo de checkout y pagos',
      proyectoCodigo: 'PRJ-01',
      practicanteCodigo: '1319855',
      estado: 'En progreso',
      area: 'Análisis y calidad',
      tipo_actividad: 'Pruebas funcionales',
      complejidad: 'Media',
      esfuerzo_estimado_horas: 12,
      plazo_horas: 16,
      carga_trabajo_horas: 6,
      disponibilidad_horas_dia: 6,
      dependencias_pendientes: 0,
    },
    {
      codigo: 'ACT-119',
      titulo: 'Auditoría de integridad de registros y validación de métricas ML',
      proyectoCodigo: 'PRJ-02',
      practicanteCodigo: '1329031',
      estado: 'Pendiente',
      area: 'Análisis y calidad',
      tipo_actividad: 'Auditoría de validación de datos',
      complejidad: 'Media',
      esfuerzo_estimado_horas: 10,
      plazo_horas: 14,
      carga_trabajo_horas: 2,
      disponibilidad_horas_dia: 5,
      dependencias_pendientes: 0,
    },
  ];

  const now = new Date();
  for (let i = 0; i < actividadesSeed.length; i++) {
    const act = actividadesSeed[i];
    const assignedDate = new Date(now.getTime() - (10 - i) * 24 * 60 * 60 * 1000);
    const limitDays = Math.max(
      1,
      Math.ceil(act.plazo_horas / act.disponibilidad_horas_dia),
    );
    const limitDate = new Date(
      assignedDate.getTime() + limitDays * 24 * 60 * 60 * 1000,
    );

    const record = await prisma.actividad.upsert({
      where: { codigo: act.codigo },
      update: {
        titulo: act.titulo,
        practicanteId: practicanteMap.get(act.practicanteCodigo)!,
        estado: act.estado,
        area: act.area,
        tipo_actividad: act.tipo_actividad,
        complejidad: act.complejidad,
        esfuerzo_estimado_horas: act.esfuerzo_estimado_horas,
        plazo_horas: act.plazo_horas,
        carga_trabajo_horas: act.carga_trabajo_horas,
        disponibilidad_horas_dia: act.disponibilidad_horas_dia,
        dependencias_pendientes: act.dependencias_pendientes,
      },
      create: {
        codigo: act.codigo,
        titulo: act.titulo,
        proyectoId: proyectoMap.get(act.proyectoCodigo)!,
        practicanteId: practicanteMap.get(act.practicanteCodigo)!,
        areaId: areaMap.get(act.area)!,
        fechaAsignacion: assignedDate,
        fechaLimite: limitDate,
        estado: act.estado,
        area: act.area,
        tipo_actividad: act.tipo_actividad,
        complejidad: act.complejidad,
        esfuerzo_estimado_horas: act.esfuerzo_estimado_horas,
        plazo_horas: act.plazo_horas,
        carga_trabajo_horas: act.carga_trabajo_horas,
        disponibilidad_horas_dia: act.disponibilidad_horas_dia,
        dependencias_pendientes: act.dependencias_pendientes,
      },
    });

    const existingPredictions = await prisma.prediccion.count({
      where: { actividadId: record.id },
    });

    if (existingPredictions === 0) {
      const predictors = {
        area: act.area,
        tipo_actividad: act.tipo_actividad,
        complejidad: act.complejidad,
        esfuerzo_estimado_horas: act.esfuerzo_estimado_horas,
        plazo_horas: act.plazo_horas,
        carga_trabajo_horas: act.carga_trabajo_horas,
        disponibilidad_horas_dia: act.disponibilidad_horas_dia,
        dependencias_pendientes: act.dependencias_pendientes,
      };
      const cls = fallbackEngine.predictClassification(predictors);
      const reg = fallbackEngine.predictRegression(predictors);

      await prisma.prediccion.create({
        data: {
          actividadId: record.id,
          incumple_plazo: cls.incumple_plazo,
          probabilidad_incumplimiento: cls.probabilidad_incumplimiento,
          esfuerzo_predicho_horas: reg.esfuerzo_predicho_horas,
          origen_inferencia: 'LOCAL_MODEL_FALLBACK',
          origen_clasificacion: 'LOCAL_MODEL_FALLBACK',
          origen_regresion: 'LOCAL_MODEL_FALLBACK',
        },
      });
    }
  }

  // 5. Tickets de soporte técnico (compatibilidad TK-1001 a TK-1010)
  const ticketsData = [
    {
      codigo: 'TK-1001',
      asunto: 'Teclado mecánico RGB sin respuesta en puerto USB-C',
      categoria: 'Garantía Periféricos',
      prioridad: 'Alta',
      estado: 'En diagnóstico',
      descripcion:
        'Cliente reporta desconexiones intermitentes en lote 2026-B. Pendiente validación en laboratorio.',
    },
    {
      codigo: 'TK-1002',
      asunto: 'Mouse inalámbrico con retraso en sensor óptico',
      categoria: 'Soporte Técnico',
      prioridad: 'Media',
      estado: 'Abierto',
      descripcion:
        'Se recomendó actualización de firmware y prueba en receptor 2.4 GHz.',
    },
    {
      codigo: 'TK-1003',
      asunto: 'Configuración de estación de diseño en oficina Lima',
      categoria: 'Infraestructura Interna',
      prioridad: 'Media',
      estado: 'Resuelto',
      descripcion:
        'Calibración de monitor y perfiles de color completados para el área de Diseño gráfico.',
    },
    {
      codigo: 'TK-1004',
      asunto: 'Acceso a repositorio Git interno para practicantes nuevos',
      categoria: 'Accesos y Cuentas',
      prioridad: 'Alta',
      estado: 'En progreso',
      descripcion:
        'Habilitación de permisos de lectura/escritura en ramas de desarrollo.',
    },
    {
      codigo: 'TK-1005',
      asunto: 'Audífonos gamer con interferencia en micrófono',
      categoria: 'Garantía Periféricos',
      prioridad: 'Baja',
      estado: 'Abierto',
      descripcion:
        'Ingresado por mostrador; pendiente prueba de cableado y adaptador.',
    },
  ];

  for (const t of ticketsData) {
    await prisma.ticketSoporte.upsert({
      where: { codigo: t.codigo },
      update: { estado: t.estado, prioridad: t.prioridad, descripcion: t.descripcion },
      create: t,
    });
  }

  // Limpiar registros legacy PRAC-* si existen (reasignando primero cualquier actividad huérfana)
  const legacyPracticantes = await prisma.practicante.findMany({
    where: { codigo: { startsWith: 'PRAC-' } },
    select: { id: true },
  });
  if (legacyPracticantes.length > 0) {
    const legacyIds = legacyPracticantes.map((p) => p.id);
    const defaultPracticanteId = practicanteMap.get('1315586')!;
    await prisma.actividad.updateMany({
      where: { practicanteId: { in: legacyIds } },
      data: { practicanteId: defaultPracticanteId },
    });
    await prisma.practicante.deleteMany({
      where: { id: { in: legacyIds } },
    });
  }

  console.log('Seed completado exitosamente.');
}

main()
  .catch((err) => {
    console.error('Error ejecutando seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
