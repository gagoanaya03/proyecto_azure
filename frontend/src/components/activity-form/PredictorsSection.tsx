'use client';

import { useEffect, useRef, useState } from 'react';
import { Info, X } from 'lucide-react';
import { AreaOperativa, NivelComplejidad } from '@/types/domain';
import { ActivityFormState } from './useActivityForm';

interface PredictorsSectionProps {
  form: ActivityFormState;
  areas: AreaOperativa[];
  complejidades: NivelComplejidad[];
  tiposDisponibles: string[];
  onAreaChange: (area: AreaOperativa) => void;
  onChange: (next: ActivityFormState) => void;
}

type PredictorKey =
  | 'area'
  | 'tipo_actividad'
  | 'complejidad'
  | 'esfuerzo_estimado_horas'
  | 'plazo_horas'
  | 'carga_trabajo_horas'
  | 'disponibilidad_horas_dia'
  | 'dependencias_pendientes';

const PREDICTOR_HELP: Record<
  PredictorKey,
  { title: string; summary: string; impact: string }
> = {
  area: {
    title: 'Área operativa',
    summary:
      'Departamento de J&S Periféricos S.A.C. donde se ejecutará la tarea (Desarrollo, Diseño gráfico, UI/UX o Análisis y calidad).',
    impact:
      'Permite al modelo ajustar la predicción según la variabilidad técnica típica de cada especialidad.',
  },
  tipo_actividad: {
    title: 'Tipo de actividad',
    summary:
      'Categoría concreta del entregable dentro del área seleccionada (por ejemplo, integración de API o prototipado en Figma).',
    impact:
      'Distingue qué entregables suelen requerir más iteraciones de revisión antes de quedar aprobados.',
  },
  complejidad: {
    title: 'Complejidad',
    summary:
      'Nivel de dificultad técnica percibida antes de iniciar la tarea (Baja, Media o Alta).',
    impact:
      'Multiplica el esfuerzo real esperado y eleva la probabilidad de retraso si el plazo es ajustado.',
  },
  esfuerzo_estimado_horas: {
    title: 'Esfuerzo estimado (h)',
    summary:
      'Horas efectivas que el jefe de área calcula inicialmente que tomará la actividad al momento de asignarla.',
    impact:
      'Es la línea base del modelo: la Regresión la compara contra carga, complejidad y dependencias para predecir las horas reales finales, y la Clasificación evalúa si cabe dentro del plazo.',
  },
  plazo_horas: {
    title: 'Plazo disponible (h)',
    summary:
      'Horas laborables reales hasta la fecha límite para entregar y validar la actividad (no días calendario × 24).',
    impact:
      'Define el margen temporal disponible; si el esfuerzo predicho supera este plazo, aumenta el riesgo de incumplimiento.',
  },
  carga_trabajo_horas: {
    title: 'Carga simultánea (h)',
    summary:
      'Total de horas que el practicante ya tiene comprometidas en otras actividades abiertas al mismo tiempo.',
    impact:
      'Mide la saturación por multitarea y el tiempo perdido al cambiar de contexto entre varios pendientes.',
  },
  disponibilidad_horas_dia: {
    title: 'Disponibilidad diaria (h/día)',
    summary:
      'Horas efectivas al día que el practicante puede dedicar a la EFP descontando sus clases y evaluaciones en SENATI.',
    impact:
      'Determina la capacidad real de avance diario; una disponibilidad baja reduce cuánto se puede avanzar dentro del plazo.',
  },
  dependencias_pendientes: {
    title: 'Dependencias pendientes',
    summary:
      'Cantidad de insumos, accesos o entregas previas de otros compañeros que aún faltan para avanzar o cerrar.',
    impact:
      'Cada dependencia introduce riesgo de bloqueo y retrabajo, elevando tanto las horas reales como el riesgo de retraso.',
  },
};

interface FieldLabelWithInfoProps {
  htmlFor: string;
  label: string;
  fieldKey: PredictorKey;
  openKey: PredictorKey | null;
  onToggle: (key: PredictorKey) => void;
  onClose: () => void;
}

function FieldLabelWithInfo({
  htmlFor,
  label,
  fieldKey,
  openKey,
  onToggle,
  onClose,
}: FieldLabelWithInfoProps) {
  const isOpen = openKey === fieldKey;
  const info = PREDICTOR_HELP[fieldKey];

  return (
    <div className="relative mb-1.5 flex items-center gap-1.5">
      <label
        htmlFor={htmlFor}
        className="text-xs font-semibold text-slate-700"
      >
        {label}
      </label>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle(fieldKey);
        }}
        aria-expanded={isOpen}
        aria-label={`Información sobre ${label}`}
        className={`btn-tactile inline-flex h-5 w-5 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
          isOpen
            ? 'bg-indigo-100 text-indigo-700'
            : 'text-slate-400 hover:bg-slate-100 hover:text-indigo-600'
        }`}
      >
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label={`Ayuda: ${info.title}`}
          onClick={(e) => e.stopPropagation()}
          className="animate-message-enter absolute top-full left-0 z-30 mt-1.5 w-72 max-w-[calc(100vw-3rem)] rounded-xl border border-slate-200 bg-white p-3.5 text-xs shadow-lg ring-1 ring-slate-900/5"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-slate-900">{info.title}</p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ayuda"
              className="rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-1.5 leading-relaxed text-slate-600">
            {info.summary}
          </p>
          <div className="mt-2 rounded-lg bg-indigo-50/80 px-2.5 py-2 text-[11px] leading-relaxed text-indigo-900">
            <strong className="font-semibold">¿Qué aporta a la predicción?</strong>{' '}
            {info.impact}
          </div>
        </div>
      )}
    </div>
  );
}

export function PredictorsSection({
  form,
  areas,
  complejidades,
  tiposDisponibles,
  onAreaChange,
  onChange,
}: PredictorsSectionProps) {
  const [openInfoKey, setOpenInfoKey] = useState<PredictorKey | null>(null);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!openInfoKey) return;

    const handleClickOutside = () => setOpenInfoKey(null);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenInfoKey(null);
    };

    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openInfoKey]);

  const toggleInfo = (key: PredictorKey) => {
    setOpenInfoKey((prev) => (prev === key ? null : key));
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby="predictors-heading"
      className="surface-card space-y-5 rounded-2xl border border-slate-200/90 p-6"
    >
      <div>
        <h2
          id="predictors-heading"
          className="text-base font-semibold text-slate-900"
        >
          2. Los 8 predictores de entrada (instante de asignación)
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Para prevenir fuga de datos (data leakage), únicamente se capturan variables
          conocidas antes de iniciar la ejecución. Haz clic en el icono{' '}
          <Info className="inline h-3 w-3 text-indigo-600" aria-hidden="true" />{' '}
          de cualquier campo para ver qué aporta a la predicción.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <FieldLabelWithInfo
            htmlFor="field-area"
            label="Área operativa"
            fieldKey="area"
            openKey={openInfoKey}
            onToggle={toggleInfo}
            onClose={() => setOpenInfoKey(null)}
          />
          <select
            id="field-area"
            value={form.area}
            onChange={(e) => onAreaChange(e.target.value as AreaOperativa)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          >
            {areas.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        <div>
          <FieldLabelWithInfo
            htmlFor="field-tipo"
            label="Tipo de actividad"
            fieldKey="tipo_actividad"
            openKey={openInfoKey}
            onToggle={toggleInfo}
            onClose={() => setOpenInfoKey(null)}
          />
          <select
            id="field-tipo"
            value={form.tipo_actividad}
            onChange={(e) =>
              onChange({ ...form, tipo_actividad: e.target.value })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          >
            {tiposDisponibles.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <FieldLabelWithInfo
            htmlFor="field-complejidad"
            label="Complejidad"
            fieldKey="complejidad"
            openKey={openInfoKey}
            onToggle={toggleInfo}
            onClose={() => setOpenInfoKey(null)}
          />
          <select
            id="field-complejidad"
            value={form.complejidad}
            onChange={(e) =>
              onChange({
                ...form,
                complejidad: e.target.value as NivelComplejidad,
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          >
            {complejidades.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div>
          <FieldLabelWithInfo
            htmlFor="field-esfuerzo"
            label="Esfuerzo estimado (h)"
            fieldKey="esfuerzo_estimado_horas"
            openKey={openInfoKey}
            onToggle={toggleInfo}
            onClose={() => setOpenInfoKey(null)}
          />
          <input
            id="field-esfuerzo"
            type="number"
            step="0.5"
            min="0.5"
            required
            value={form.esfuerzo_estimado_horas}
            onChange={(e) =>
              onChange({ ...form, esfuerzo_estimado_horas: e.target.value })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Horas efectivas estimadas inicialmente (&gt; 0).
          </p>
        </div>

        <div>
          <FieldLabelWithInfo
            htmlFor="field-plazo"
            label="Plazo disponible (h)"
            fieldKey="plazo_horas"
            openKey={openInfoKey}
            onToggle={toggleInfo}
            onClose={() => setOpenInfoKey(null)}
          />
          <input
            id="field-plazo"
            type="number"
            step="0.5"
            min="0.5"
            required
            value={form.plazo_horas}
            onChange={(e) => onChange({ ...form, plazo_horas: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-amber-700">
            Horas laborables reales disponibles (no días calendario × 24).
          </p>
        </div>

        <div>
          <FieldLabelWithInfo
            htmlFor="field-carga"
            label="Carga simultánea (h)"
            fieldKey="carga_trabajo_horas"
            openKey={openInfoKey}
            onToggle={toggleInfo}
            onClose={() => setOpenInfoKey(null)}
          />
          <input
            id="field-carga"
            type="number"
            step="0.5"
            min="0"
            required
            value={form.carga_trabajo_horas}
            onChange={(e) =>
              onChange({ ...form, carga_trabajo_horas: e.target.value })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Horas comprometidas en otras actividades simultáneas (&ge; 0).
          </p>
        </div>

        <div>
          <FieldLabelWithInfo
            htmlFor="field-disponibilidad"
            label="Disponibilidad diaria (h/día)"
            fieldKey="disponibilidad_horas_dia"
            openKey={openInfoKey}
            onToggle={toggleInfo}
            onClose={() => setOpenInfoKey(null)}
          />
          <input
            id="field-disponibilidad"
            type="number"
            step="0.5"
            min="0.5"
            max="8"
            required
            value={form.disponibilidad_horas_dia}
            onChange={(e) =>
              onChange({ ...form, disponibilidad_horas_dia: e.target.value })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Rango operativo válido: 0.5 a 8.0 horas/día.
          </p>
        </div>

        <div>
          <FieldLabelWithInfo
            htmlFor="field-dependencias"
            label="Dependencias pendientes"
            fieldKey="dependencias_pendientes"
            openKey={openInfoKey}
            onToggle={toggleInfo}
            onClose={() => setOpenInfoKey(null)}
          />
          <input
            id="field-dependencias"
            type="number"
            step="1"
            min="0"
            required
            value={form.dependencias_pendientes}
            onChange={(e) =>
              onChange({ ...form, dependencias_pendientes: e.target.value })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Entero &ge; 0: cantidad de bloqueos o insumos previos sin resolver.
          </p>
        </div>
      </div>
    </section>
  );
}
