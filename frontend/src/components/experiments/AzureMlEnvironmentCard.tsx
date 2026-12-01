import { Cloud, Cpu, Globe, Layers, ShieldCheck } from 'lucide-react';
import { ExperimentsSummary } from '@/types/domain';

interface AzureMlEnvironmentCardProps {
  entorno: ExperimentsSummary['entornoAzureMl'];
}

export function AzureMlEnvironmentCard({ entorno }: AzureMlEnvironmentCardProps) {
  const { particiones } = entorno;

  return (
    <section
      aria-labelledby="entorno-azure-ml-heading"
      className="surface-card animate-card-enter stagger-1 rounded-2xl border border-slate-200/90 p-5"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="entorno-azure-ml-heading"
            className="text-base font-semibold text-slate-900"
          >
            Entorno de Entrenamiento en Azure Machine Learning
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Infraestructura reproducible de Fase I y contrato de 8 predictores sin fuga de datos
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
          <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
          {entorno.suscripcion}
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Cloud className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            Workspace
          </dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900">
            {entorno.workspace}
          </dd>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Cpu className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            Clúster de cómputo
          </dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900">
            {entorno.cluster}
          </dd>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Globe className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            Región Azure
          </dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900">
            {entorno.region}
          </dd>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Layers className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            Partición estratificada
          </dt>
          <dd className="mt-1 text-sm font-semibold tabular-nums text-slate-900">
            {particiones.entrenamiento}% / {particiones.validacion}% / {particiones.prueba}%
          </dd>
        </div>
      </dl>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            División del dataset (Entrenamiento · Validación · Prueba)
          </p>
          <div
            className="mt-2.5 flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
            role="img"
            aria-label={`Entrenamiento ${particiones.entrenamiento} por ciento, Validación ${particiones.validacion} por ciento, Prueba ${particiones.prueba} por ciento`}
          >
            <div
              className="bg-indigo-600"
              style={{ width: `${particiones.entrenamiento}%` }}
            />
            <div
              className="bg-sky-500"
              style={{ width: `${particiones.validacion}%` }}
            />
            <div
              className="bg-emerald-500"
              style={{ width: `${particiones.prueba}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
              Entrenamiento: <strong className="tabular-nums">{particiones.entrenamiento}%</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
              Validación: <strong className="tabular-nums">{particiones.validacion}%</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Prueba: <strong className="tabular-nums">{particiones.prueba}%</strong>
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            8 predictores disponibles al momento de asignación
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {entorno.predictoresUsados.map((predictor) => (
              <code
                key={predictor}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700"
              >
                {predictor}
              </code>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
          aria-hidden="true"
        />
        <p className="leading-relaxed">{entorno.declaracionTransparencia}</p>
      </div>
    </section>
  );
}
