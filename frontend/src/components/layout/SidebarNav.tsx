'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  BarChart3,
  Bot,
  LayoutDashboard,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';

const NAV_ITEMS = [
  {
    href: '/',
    label: 'Panel Operativo',
    description: 'KPIs y actividades',
    icon: LayoutDashboard,
  },
  {
    href: '/actividades/nueva',
    label: 'Nueva Actividad',
    description: '8 predictores e inferencia',
    icon: PlusCircle,
  },
  {
    href: '/asistente',
    label: 'Asistente IA',
    description: 'Asistente J&S · Foundry',
    icon: Bot,
  },
  {
    href: '/experimentos',
    label: 'Experimentos Fase I',
    description: 'Métricas Azure ML',
    icon: BarChart3,
  },
];

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Navegación principal"
      className="flex w-full shrink-0 flex-col border-b border-slate-200/90 bg-white/95 backdrop-blur-xs lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:border-r lg:border-b-0 xl:w-72"
    >
      <div className="flex items-center gap-3 border-b border-slate-200/80 px-5 py-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 to-indigo-950 text-white shadow-xs">
          <Activity className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight text-slate-900">
            J&amp;S Periféricos S.A.C.
          </p>
          <p className="truncate text-xs text-slate-500">
            Gestión Predictiva IA
          </p>
        </div>
      </div>

      <nav className="flex flex-row gap-1 overflow-x-auto p-3 lg:flex-1 lg:flex-col lg:gap-1.5 lg:overflow-y-auto lg:p-3.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`btn-tactile group relative flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                isActive
                  ? 'bg-indigo-50/90 font-semibold text-indigo-700 ring-1 ring-indigo-200/70'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="hidden h-5 w-1 rounded-full bg-indigo-600 lg:block"
                />
              )}
              <Icon
                className={`h-4 w-4 shrink-0 transition-colors ${
                  isActive
                    ? 'text-indigo-600'
                    : 'text-slate-400 group-hover:text-slate-600'
                }`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="truncate leading-tight">{item.label}</p>
                <p className="hidden truncate text-xs font-normal text-slate-400 lg:block">
                  {item.description}
                </p>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="hidden border-t border-slate-200/80 p-4 lg:block">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-xs text-slate-600">
          <div className="mb-1 flex items-center gap-1.5 font-semibold text-slate-800">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            <span>Uso ético y académico</span>
          </div>
          <p className="leading-relaxed">
            Evalúa exclusivamente condiciones de la actividad al momento de asignación.
            No califica personas.
          </p>
        </div>
      </div>
    </aside>
  );
}
