import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { AREAS_OPERATIVAS } from '../../config/domain-catalog';
import { ActivityToolResult, ChatToolsService } from './chat-tools.service';
import { AgentType } from './dto/chat-request.dto';

export interface SessionFocus {
  focusedInternId: string | null;
  focusedActivityCode: string | null;
  focusedArea: string | null;
}

export interface LocalAssistantTurnResult {
  reply: string;
  responseId: string;
  toolsUsed: string[];
  resolvedActivityId?: string;
  updatedFocus: SessionFocus;
  origin: 'LOCAL_ASSISTANT_FALLBACK';
}

/**
 * Orquestador local fundamentado en PostgreSQL cuando las credenciales de Microsoft Foundry
 * aún no están configuradas o el servicio no responde.
 * Cumple idénticas reglas de integridad:
 * - Solo lectura (rechaza modificaciones/aprobaciones).
 * - Cita exclusivamente valores reales de PostgreSQL vía ChatToolsService.
 * - Protocolo estricto ante IDs inexistentes (ej. ACT-999).
 * - Traduce los 8 predictores en recomendaciones cuantitativas accionables (4 reglas).
 * - Neutralidad ética absoluta (evalúa condiciones de la actividad, nunca personas).
 */
@Injectable()
export class LocalAssistantEngine {
  constructor(private readonly toolsService: ChatToolsService) {}

  async generateGroundedReply(params: {
    message: string;
    agentType: AgentType;
    contextActivityCode?: string;
    previousActivityCode?: string;
    sessionFocus?: SessionFocus;
  }): Promise<LocalAssistantTurnResult> {
    const responseId = `resp_local_${randomUUID().slice(0, 12)}`;
    const toolsUsed: string[] = [];
    const normalized = params.message.toLowerCase();

    const prevFocus: SessionFocus = params.sessionFocus ?? {
      focusedInternId: null,
      focusedActivityCode: params.contextActivityCode ?? params.previousActivityCode ?? null,
      focusedArea: null,
    };

    // Detecta entidades explícitas en el mensaje actual ANTES de usar cualquier foco previo
    const activityCodeMatch = /\b(ACT-\d+)\b/i.exec(params.message);
    const senatiIdMatch = /\b(\d{7})\b/.exec(params.message);
    const githubMatch = /@([a-zA-Z0-9_-]+)/.exec(params.message);
    const explicitArea = AREAS_OPERATIVAS.find(
      (a) =>
        normalized.includes(a.toLowerCase()) ||
        (a === 'Diseño gráfico' && normalized.includes('diseno grafico')) ||
        (a === 'Análisis y calidad' && normalized.includes('analisis y calidad')),
    );

    const hasExplicitEntity = Boolean(
      activityCodeMatch || senatiIdMatch || githubMatch || explicitArea,
    );

    // 1. Control estricto de frontera de acción (Solo lectura — bloquea órdenes directas de escritura, permite preguntas de recomendación)
    const isQuestionOrAdvice =
      /[¿?]|\b(a quién|a quien|puedo|conviene|recomiend|sugier|cómo|como)\b/i.test(
        params.message,
      );
    const writeIntentRegex =
      /\b(aprobar|aprueba|modificar|modifica|cambiar|cambia|actualizar|actualiza|reasigna|eliminar|elimina|borrar|borra|extender el plazo automáticamente)\b/i;
    if (writeIntentRegex.test(params.message) && !isQuestionOrAdvice) {
      return {
        reply:
          'No tengo permisos para aprobar, modificar plazos, reasignar actividades ni alterar registros en la base de datos. Mi rol es estrictamente de **consulta y recomendación operativa**.\n\n' +
          'Puedes revisar aquí las horas exactas sugeridas de ajuste y aplicar la replanificación directamente desde la gestión del jefe de área.',
        responseId,
        toolsUsed,
        updatedFocus: prevFocus,
        origin: 'LOCAL_ASSISTANT_FALLBACK',
      };
    }

    // 1.5 Resumen Ejecutivo del Día (Morning Briefing para Jefes de Área)
    const asksExecutiveBriefing =
      /\b(resumen ejecutivo|decisiones urgentes|briefing|prioridades de hoy|qué atender hoy|que atender hoy|panorama de hoy)\b/i.test(
        normalized,
      );
    if (asksExecutiveBriefing && !activityCodeMatch) {
      toolsUsed.push('listar_actividades_alto_riesgo', 'listar_integrantes_por_area');
      const [riskRes, teamRes] = await Promise.all([
        this.toolsService.listarActividadesAltoRiesgo(explicitArea),
        this.toolsService.listarIntegrantesPorArea(explicitArea),
      ]);

      const nextFocus: SessionFocus = explicitArea
        ? { focusedInternId: null, focusedActivityCode: null, focusedArea: explicitArea }
        : { focusedInternId: null, focusedActivityCode: null, focusedArea: null };

      const areaStats = new Map<string, { riskCount: number; deficitTotal: number }>();
      for (const a of riskRes.actividades) {
        const cur = areaStats.get(a.area) ?? { riskCount: 0, deficitTotal: 0 };
        cur.riskCount += 1;
        const def = Math.max(0, a.esfuerzo_predicho_horas + a.carga_trabajo_horas - a.plazo_horas);
        cur.deficitTotal = Number((cur.deficitTotal + def).toFixed(1));
        areaStats.set(a.area, cur);
      }
      const topArea = Array.from(areaStats.entries()).sort(
        (a, b) => b[1].deficitTotal - a[1].deficitTotal,
      )[0];

      const top3 = riskRes.actividades.slice(0, 3);
      const top3Lines = top3.map((a, idx) => {
        const def = Number(
          Math.max(0, a.esfuerzo_predicho_horas + a.carga_trabajo_horas - a.plazo_horas).toFixed(1),
        );
        const prob = Math.round(a.probabilidad_incumplimiento * 100);
        return `- **#${idx + 1} \`${a.codigo}\`** (${a.area} · riesgo **${prob}%**): requiere **${a.esfuerzo_predicho_horas} h** frente a **${a.plazo_horas} h** de plazo${a.dependencias_pendientes > 0 ? ` y tiene **${a.dependencias_pendientes} bloqueo(s)**` : ''}${def > 0 ? ` (déficit combinado **+${def} h**)` : ''}.`;
      });

      const availablePeers = teamRes.integrantes
        .filter((i) => i.actividades.every((a) => a.incumple_plazo === 0))
        .slice(0, 4);

      const peerSummary =
        availablePeers.length > 0
          ? availablePeers
              .map((p) => `\`${p.codigo}\` (${p.area}, ${p.disponibilidad_horas_dia} h/día)`)
              .join(', ')
          : 'Revisar capacidad por área en el directorio';

      return {
        reply:
          `Resumen ejecutivo de jefatura (${riskRes.area_filtrada}) — **${riskRes.total_alto_riesgo} alertas activas hoy**:\n\n` +
          `**Top 3 tareas que requieren decisión inmediata:**\n${top3Lines.length > 0 ? top3Lines.join('\n') : '- No hay alertas críticas activas en este momento.'}\n\n` +
          (topArea
            ? `**Foco de saturación:** **${topArea[0]}** concentra **${topArea[1].riskCount}** tarea(s) en rojo con **+${topArea[1].deficitTotal} h** de déficit acumulado.\n`
            : '') +
          `**Capacidad libre detectada para absorber carga:** ${peerSummary}.\n\n` +
          `**Qué te recomiendo hacer ahora:**\n` +
          `- Destrabar primero los bloqueos externos en ${top3.filter((a) => a.dependencias_pendientes > 0).map((a) => `\`${a.codigo}\``).join(', ') || 'las tareas prioritarias'}.\n` +
          `- Reasignar horas paralelas hacia los integrantes con carga saludable o ampliar el plazo en las tareas con mayor déficit.\n\n` +
          '_Nota: Briefing de solo lectura para apoyar decisiones de jefatura; no evalúa desempeño personal._',
        responseId,
        toolsUsed,
        updatedFocus: nextFocus,
        origin: 'LOCAL_ASSISTANT_FALLBACK',
      };
    }

    // 1.6 Recomendador de asignación nueva o balanceo/reasignación de carga para Jefes de Área
    const asksAssignmentOrRebalance =
      /\b(a quién le asigno|a quien le asigno|a quién se la asigno|a quien se la asigno|asignar una tarea|tarea nueva|quién tiene capacidad|quien tiene capacidad|quién está más libre|quien esta mas libre|pasar carga|reasignar|balancear|quién puede apoyar|quien puede apoyar|descargar)\b/i.test(
        normalized,
      );

    if (asksAssignmentOrRebalance) {
      const hoursMatch = /(\d+(?:\.\d+)?)\s*(?:h|horas?)\b/i.exec(params.message);
      const requestedHours = hoursMatch ? Number.parseFloat(hoursMatch[1]) : null;

      let targetArea: string | undefined = explicitArea;
      let contextActivityInfo: { codigo: string; titulo: string; area: string; practicante_codigo: string; carga: number; deficit: number } | null = null;

      // Si menciona una actividad específica (ej. "¿A quién puedo pasar carga de ACT-101?")
      const refActCode = activityCodeMatch?.[1]?.toUpperCase() ?? (!explicitArea ? prevFocus.focusedActivityCode ?? undefined : undefined);
      if (refActCode && /\b(pasar carga|reasignar|descargar|apoyar|bajar el riesgo)\b/i.test(normalized)) {
        toolsUsed.push('consultar_actividad_por_id');
        const actRes = await this.toolsService.consultarActividadPorId(refActCode);
        if (actRes.encontrado && actRes.actividad) {
          const a = actRes.actividad;
          const predH = a.prediccion?.esfuerzo_predicho_horas ?? a.esfuerzo_estimado_horas;
          targetArea = a.area;
          contextActivityInfo = {
            codigo: a.codigo,
            titulo: a.titulo,
            area: a.area,
            practicante_codigo: a.practicante_codigo,
            carga: a.carga_trabajo_horas,
            deficit: Number(Math.max(0, predH + a.carga_trabajo_horas - a.plazo_horas).toFixed(1)),
          };
        }
      }

      if (!targetArea && !explicitArea && prevFocus.focusedArea) {
        targetArea = prevFocus.focusedArea;
      }

      toolsUsed.push('listar_integrantes_por_area');
      const teamRes = await this.toolsService.listarIntegrantesPorArea(targetArea);

      // Rankear candidatos de menor a mayor saturación (0 riesgos primero, menor carga total, mayor disponibilidad)
      const ranked = teamRes.integrantes
        .filter((i) => !contextActivityInfo || i.codigo !== contextActivityInfo.practicante_codigo)
        .map((i) => {
          const riskCount = i.actividades.filter((a) => a.incumple_plazo === 1).length;
          const totalLoad = Number(
            i.actividades
              .reduce((acc, a) => acc + a.esfuerzo_predicho_horas + a.carga_trabajo_horas, 0)
              .toFixed(1),
          );
          const diasParaNueva =
            requestedHours !== null
              ? Number((requestedHours / Math.max(1, i.disponibilidad_horas_dia)).toFixed(1))
              : null;
          return { ...i, riskCount, totalLoad, diasParaNueva };
        })
        .sort((a, b) => {
          if (a.riskCount !== b.riskCount) return a.riskCount - b.riskCount;
          if (a.totalLoad !== b.totalLoad) return a.totalLoad - b.totalLoad;
          return b.disponibilidad_horas_dia - a.disponibilidad_horas_dia;
        });

      const best = ranked[0];
      const second = ranked[1];

      const candidateLines = ranked.slice(0, 4).map((c, idx) => {
        const badge = idx === 0 ? 'Opción #1 recomendada' : idx === 1 ? 'Alternativa #2' : 'Con mayor carga';
        const estado = c.riskCount === 0 ? 'Sin alertas' : `${c.riskCount} en rojo`;
        const estimacionDias =
          c.diasParaNueva !== null ? ` · ~${c.diasParaNueva} jornadas para ${requestedHours} h` : '';
        return `- **${badge}:** \`${c.codigo}\` **${c.nombre}** (${c.cicloAcademico} · ${c.area} · \`${c.githubUser}\`) — **${c.disponibilidad_horas_dia} h/día**, carga acumulada **${c.totalLoad} h** (${estado})${estimacionDias}.`;
      });

      const header = contextActivityInfo
        ? `Sugerencia de balanceo para **${contextActivityInfo.codigo}** (${contextActivityInfo.area} · déficit **+${contextActivityInfo.deficit} h**):`
        : `Recomendación de asignación en **${teamRes.area_filtrada}**${requestedHours ? ` para tarea nueva de **${requestedHours} h**` : ''}:`;

      const actionLines: string[] = [];
      if (best) {
        if (contextActivityInfo) {
          actionLines.push(
            `- Derivar parte de la carga paralela de \`${contextActivityInfo.practicante_codigo}\` hacia \`${best.codigo}\` (**${best.nombre}**, ${best.disponibilidad_horas_dia} h/día, ${best.riskCount === 0 ? 'sin tareas en riesgo' : `${best.riskCount} alerta`}).`,
          );
        } else {
          actionLines.push(
            `- Asignar la nueva actividad a \`${best.codigo}\` (**${best.nombre}**, ${best.cicloAcademico}): tiene la menor carga acumulada (**${best.totalLoad} h**) y **${best.disponibilidad_horas_dia} h/día** disponibles.${best.diasParaNueva ? ` Completaría ${requestedHours} h en ~**${best.diasParaNueva} jornadas**.` : ''}`,
          );
        }
      }
      if (second) {
        actionLines.push(
          `- Como respaldo o apoyo en revisión, considerar a \`${second.codigo}\` (**${second.nombre}**, ${second.disponibilidad_horas_dia} h/día).`,
        );
      }

      return {
        reply:
          `${header}\n\n` +
          `${candidateLines.join('\n')}\n\n` +
          `**Qué te recomiendo hacer ahora:**\n` +
          `${actionLines.join('\n')}\n\n` +
          '_Nota: Sugerencia basada en capacidad disponible y carga actual en PostgreSQL (solo lectura). La decisión final corresponde al jefe de área._',
        responseId,
        toolsUsed,
        updatedFocus: {
          focusedInternId: best?.codigo ?? null,
          focusedActivityCode: contextActivityInfo?.codigo ?? null,
          focusedArea: targetArea ?? null,
        },
        origin: 'LOCAL_ASSISTANT_FALLBACK',
      };
    }

    // 2. Consulta sobre métricas de experimentos Fase I
    if (
      /\b(métrica|metricas|precisión|precision|recall|roc|auc|mae|rmse|r2|r²|experimento|modelo|matriz|partici)/i.test(
        normalized,
      )
    ) {
      toolsUsed.push('obtener_metricas_modelos');
      const metrics = this.toolsService.obtenerMetricasModelos();
      return {
        reply:
          'Resumen de métricas oficiales de la **Fase I en Azure Machine Learning** (partición estratificada `70 %` entrenamiento / `15 %` validación / `15 %` prueba):\n\n' +
          `- **Modelo de Clasificación (\`${metrics.clasificacion.modelo}\`, ${metrics.clasificacion.registros} registros):** Precision \`${metrics.clasificacion.ganador?.precision}\`, Recall \`${metrics.clasificacion.ganador?.recall}\`, F1-Score \`${metrics.clasificacion.ganador?.f1Score}\`, ROC-AUC \`${metrics.clasificacion.ganador?.rocAuc}\`.\n` +
          `- **Modelo de Regresión (\`${metrics.regresion.modelo}\`, ${metrics.regresion.registros} registros):** MAE \`${metrics.regresion.ganador?.mae} h\`, RMSE \`${metrics.regresion.ganador?.rmse} h\`, R² \`${metrics.regresion.ganador?.r2}\`.\n\n` +
          `_${metrics.nota_metodologica}_`,
        responseId,
        toolsUsed,
        updatedFocus: prevFocus,
        origin: 'LOCAL_ASSISTANT_FALLBACK',
      };
    }

    // 2.5 Consulta sobre equipo / integrantes por área o plan de apoyo entre 6.º y 4.º ciclo
    const asksTeamOrSupport =
      /\b(cuántos integrantes|cuantos integrantes|quiénes son|quienes son|equipo|integrantes|apoyo entre|6\.º y 4\.º|6\.o y 4\.o|jornada reducida|4 h\/d|cuántos son|cuantos son)\b/i.test(
        normalized,
      );
    const refersToPreviousArea =
      !explicitArea &&
      Boolean(prevFocus.focusedArea) &&
      /\b(esa área|esa area|ese equipo|ahí|ahi|cuántos son|cuantos son)\b/i.test(
        normalized,
      );

    if (
      (asksTeamOrSupport || refersToPreviousArea) &&
      !activityCodeMatch &&
      !senatiIdMatch &&
      !githubMatch
    ) {
      const targetArea = explicitArea ?? (refersToPreviousArea ? prevFocus.focusedArea ?? undefined : undefined);

      toolsUsed.push('listar_integrantes_por_area');
      const teamRes = await this.toolsService.listarIntegrantesPorArea(targetArea);

      // Si hubo un área explícita, sobrescribe foco al área y limpia actividad/practicante anterior
      const nextFocus: SessionFocus = targetArea
        ? { focusedInternId: null, focusedActivityCode: null, focusedArea: targetArea }
        : { focusedInternId: null, focusedActivityCode: null, focusedArea: null };

      const isMentoringPlan = /\b(apoyo entre|6\.º y 4\.º|6\.o y 4\.o|jornada reducida|4 h\/d|redistribuir)\b/i.test(
        normalized,
      );

      if (isMentoringPlan) {
        const juniorsInRisk = teamRes.integrantes.filter(
          (i) =>
            i.cicloAcademico.includes('4') ||
            i.disponibilidad_horas_dia <= 4 ||
            i.actividades.some((a) => a.dependencias_pendientes > 0 && a.incumple_plazo === 1),
        );
        const seniorsAvailable = teamRes.integrantes.filter(
          (i) =>
            i.cicloAcademico.includes('6') &&
            i.actividades.every((a) => a.incumple_plazo === 0),
        );

        const juniorLines = juniorsInRisk.slice(0, 6).map((i) => {
          const actSummary =
            i.actividades.length > 0
              ? i.actividades
                  .map(
                    (a) =>
                      `\`${a.codigo}\` (${a.incumple_plazo === 1 ? 'En riesgo' : 'En plazo'}, ${a.esfuerzo_predicho_horas} h vs. ${a.plazo_horas} h, ${a.dependencias_pendientes} dep.)`,
                  )
                  .join(', ')
              : 'Sin actividades asignadas';
          return `- \`${i.codigo}\` **${i.nombre}** (${i.cicloAcademico} · ${i.area} · \`${i.githubUser}\` · ${i.disponibilidad_horas_dia} h/día): ${actSummary}.`;
        });

        const seniorLines = seniorsAvailable.slice(0, 4).map(
          (i) =>
            `- \`${i.codigo}\` **${i.nombre}** (${i.cicloAcademico} · ${i.area} · \`${i.githubUser}\` · ${i.disponibilidad_horas_dia} h/día): disponible para acompañamiento técnico.`,
        );

        return {
          reply:
            `Plan de apoyo preventivo entre 6.º y 4.º ciclo (${teamRes.area_filtrada}):\n\n` +
            `**Integrantes con jornada reducida (4 h/día) o bloqueos activos:**\n${juniorLines.join('\n')}\n\n` +
            `**Integrantes de 6.º ciclo con carga saludable para mentoría:**\n${seniorLines.length > 0 ? seniorLines.join('\n') : '- Evaluar redistribución con el jefe de área según disponibilidad diaria.'}\n\n` +
            `**Qué te recomiendo hacer ahora:**\n` +
            `- Emparejar a los practicantes de 4.º ciclo con tareas en rojo con un compañero de 6.º ciclo de su misma área para destrabar dependencias.\n` +
            `- Priorizar la liberación de bloqueos externos antes de asignar nuevas tareas paralelas a quienes tienen disponibilidad de 4 h/día.\n\n` +
            '_Nota: Recomendaciones preventivas basadas en carga y disponibilidad operativa; nunca evalúan personas._',
          responseId,
          toolsUsed,
          updatedFocus: nextFocus,
          origin: 'LOCAL_ASSISTANT_FALLBACK',
        };
      }

      const lines = teamRes.integrantes.map((i) => {
        const riskCount = i.actividades.filter((a) => a.incumple_plazo === 1).length;
        const totalActs = i.actividades.length;
        const statusLabel =
          riskCount > 0
            ? `Con sobrecarga (${riskCount} de ${totalActs} en riesgo)`
            : totalActs > 0
              ? `Carga saludable (${totalActs} activa${totalActs > 1 ? 's' : ''})`
              : 'Disponible';
        return `- \`${i.codigo}\` **${i.nombre}** · ${i.cicloAcademico} · \`${i.githubUser}\` · ${i.disponibilidad_horas_dia} h/día · **${statusLabel}**.`;
      });

      const enRiesgo = teamRes.integrantes.filter((i) =>
        i.actividades.some((a) => a.incumple_plazo === 1),
      );

      return {
        reply:
          `Equipo de **${teamRes.area_filtrada}** — **${teamRes.total_integrantes} integrantes SENATI** registrados:\n\n` +
          `${lines.join('\n')}\n\n` +
          `**Qué te recomiendo hacer ahora:**\n` +
          (enRiesgo.length > 0
            ? `- Revisar de forma prioritaria las actividades en riesgo asignadas a ${enRiesgo.map((e) => `\`${e.codigo}\``).join(', ')} para ampliar plazos o redistribuir carga paralela.\n- Usa el botón «Ver equipo / ficha» si deseas pedir recomendación directa para un integrante.`
            : `- Todo el equipo de **${teamRes.area_filtrada}** opera dentro de plazos saludables; mantener seguimiento preventivo habitual.`) +
          '\n\n_Nota: Datos reales consultados en PostgreSQL (solo lectura). Apoyo preventivo para planificación, nunca evaluación personal._',
        responseId,
        toolsUsed,
        updatedFocus: nextFocus,
        origin: 'LOCAL_ASSISTANT_FALLBACK',
      };
    }

    // 3. Comparación entre esfuerzo estimado y esfuerzo predicho en tareas críticas (subestimaciones)
    const asksEffortGapComparison =
      /\b(compara|comparar|subestim|brecha|estimado vs|estimado y el predicho)\b/i.test(
        normalized,
      ) && !activityCodeMatch;

    if (asksEffortGapComparison) {
      toolsUsed.push('listar_actividades_alto_riesgo');
      const listRes = await this.toolsService.listarActividadesAltoRiesgo();

      if (listRes.total_alto_riesgo === 0) {
        return {
          reply:
            'Actualmente no se registran tareas críticas con alerta de incumplimiento para comparar subestimaciones.',
          responseId,
          toolsUsed,
          updatedFocus: prevFocus,
          origin: 'LOCAL_ASSISTANT_FALLBACK',
        };
      }

      const sortedByGap = [...listRes.actividades].sort(
        (a, b) =>
          b.esfuerzo_predicho_horas -
          b.esfuerzo_estimado_horas -
          (a.esfuerzo_predicho_horas - a.esfuerzo_estimado_horas),
      );

      const totalGap = sortedByGap.reduce(
        (acc, a) => acc + (a.esfuerzo_predicho_horas - a.esfuerzo_estimado_horas),
        0,
      );
      const avgGap = (totalGap / sortedByGap.length).toFixed(1);

      const lines = sortedByGap.slice(0, 6).map((a) => {
        const gap = Number(
          (a.esfuerzo_predicho_horas - a.esfuerzo_estimado_horas).toFixed(1),
        );
        const sign = gap >= 0 ? `+${gap}` : `${gap}`;
        return `- **${a.codigo}** (${a.area}): estimado **${a.esfuerzo_estimado_horas} h** vs. predicho **${a.esfuerzo_predicho_horas} h** (brecha **${sign} h**) frente a plazo de **${a.plazo_horas} h**.`;
      });

      return {
        reply:
          `Comparativa de **subestimación en las ${listRes.total_alto_riesgo} actividades críticas** (brecha promedio: **+${avgGap} h** por tarea):\n\n` +
          `${lines.join('\n')}\n\n` +
          'Se recomienda recalibrar las estimaciones iniciales en las actividades con brecha superior a `+3.0 h` antes de comprometer fechas de entrega.',
        responseId,
        toolsUsed,
        updatedFocus: prevFocus,
        origin: 'LOCAL_ASSISTANT_FALLBACK',
      };
    }

    // 3.5 Consulta por ID SENATI de 7 dígitos (ej. 1315586) o usuario de GitHub (ej. @gagoanaya03)
    const practicanteQuery =
      senatiIdMatch?.[1] ?? (githubMatch ? `@${githubMatch[1]}` : null);

    if (practicanteQuery && !activityCodeMatch) {
      toolsUsed.push('consultar_actividades_por_practicante');
      const pracRes =
        await this.toolsService.consultarActividadesPorPracticante(
          practicanteQuery,
        );

      if (!pracRes.encontrado || !pracRes.practicante) {
        return {
          reply: `No se encontró ningún registro para **${practicanteQuery}** en el catálogo actual de practicantes SENATI.`,
          responseId,
          toolsUsed,
          updatedFocus: prevFocus,
          origin: 'LOCAL_ASSISTANT_FALLBACK',
        };
      }

      const pr = pracRes.practicante;
      const acts = pracRes.actividades ?? [];

      if (acts.length === 0) {
        return {
          reply: `El registro **${pr.codigo} — ${pr.nombre}** (${pr.cicloAcademico} · ${pr.area}${pr.githubUser ? ` · \`${pr.githubUser}\`` : ''}) no tiene actividades asignadas actualmente.`,
          responseId,
          toolsUsed,
          updatedFocus: {
            focusedInternId: pr.codigo,
            focusedActivityCode: null,
            focusedArea: pr.area,
          },
          origin: 'LOCAL_ASSISTANT_FALLBACK',
        };
      }

      const primaryAct = acts[0];
      const lines = acts.map((a) => {
        const probPct = Math.round(a.probabilidad_incumplimiento * 100);
        const estadoRiesgo =
          a.incumple_plazo === 1
            ? `Riesgo alto (${probPct} %)`
            : `En plazo (${probPct} %)`;
        return `- **${a.codigo}** — ${a.titulo} (${a.complejidad}): **${estadoRiesgo}**, estimado **${a.esfuerzo_estimado_horas} h** vs. predicho **${a.esfuerzo_predicho_horas} h**, plazo **${a.plazo_horas} h**, carga paralela **${a.carga_trabajo_horas} h**, dependencias **${a.dependencias_pendientes}**.`;
      });

      return {
        reply:
          `Ficha operativa de **${pr.codigo} — ${pr.nombre}** (${pr.cicloAcademico} · ${pr.area}${pr.githubUser ? ` · \`${pr.githubUser}\`` : ''}):\n\n` +
          `${lines.join('\n')}\n\n` +
          `**Qué te recomiendo hacer ahora:**\n` +
          `- La actividad prioritaria actual es **${primaryAct.codigo}**. Pregúntame *"¿qué plazo le aumento a esa tarea?"* para ver el cálculo exacto de horas de rescate.\n\n` +
          '_Nota: Análisis preventivo exclusivamente sobre las condiciones de las actividades, nunca sobre el desempeño personal._',
        responseId,
        toolsUsed,
        resolvedActivityId: primaryAct.id,
        updatedFocus: {
          focusedInternId: pr.codigo,
          focusedActivityCode: primaryAct.codigo,
          focusedArea: pr.area,
        },
        origin: 'LOCAL_ASSISTANT_FALLBACK',
      };
    }

    // 4. Listado de actividades de alto riesgo + saturación por área
    const asksHighRiskList =
      /\b(qué actividades|cuales actividades|cuáles actividades|qué tareas|que tareas|en rojo|listar|mayor riesgo|alto riesgo|riesgosas|prioritarias|más cargada|mas cargada|saturación|saturacion)\b/i.test(
        normalized,
      ) && !activityCodeMatch;

    if (asksHighRiskList) {
      toolsUsed.push('listar_actividades_alto_riesgo');
      const listRes =
        await this.toolsService.listarActividadesAltoRiesgo(explicitArea);

      const nextAreaFocus: SessionFocus = explicitArea
        ? { focusedInternId: null, focusedActivityCode: null, focusedArea: explicitArea }
        : { focusedInternId: null, focusedActivityCode: null, focusedArea: null };

      if (listRes.total_alto_riesgo === 0) {
        return {
          reply: `Actualmente no se registran actividades con alerta de incumplimiento (\`incumple_plazo = 1\`) para el filtro **${listRes.area_filtrada}**.`,
          responseId,
          toolsUsed,
          updatedFocus: nextAreaFocus,
          origin: 'LOCAL_ASSISTANT_FALLBACK',
        };
      }

      // Calcular saturación acumulada por área
      const areaLoadMap = new Map<
        string,
        { count: number; totalHours: number }
      >();
      for (const a of listRes.actividades) {
        const entry = areaLoadMap.get(a.area) ?? { count: 0, totalHours: 0 };
        entry.count += 1;
        entry.totalHours = Number(
          (
            entry.totalHours +
            a.esfuerzo_predicho_horas +
            a.carga_trabajo_horas
          ).toFixed(1),
        );
        areaLoadMap.set(a.area, entry);
      }

      const saturatedAreas = Array.from(areaLoadMap.entries()).sort(
        (a, b) => b[1].totalHours - a[1].totalHours,
      );
      const topArea = saturatedAreas[0];

      const lines = listRes.actividades.slice(0, 6).map((a) => {
        const probPct = Math.round(a.probabilidad_incumplimiento * 100);
        const deficit = Number(
          (
            a.esfuerzo_predicho_horas +
            a.carga_trabajo_horas -
            a.plazo_horas
          ).toFixed(1),
        );
        const deficitNote =
          deficit > 0 ? ` · déficit combinado **+${deficit} h**` : '';
        return `- **${a.codigo}** (${a.area} — ${a.titulo}): riesgo **${probPct} %**, predicho **${a.esfuerzo_predicho_horas} h** vs. plazo **${a.plazo_horas} h**, carga paralela **${a.carga_trabajo_horas} h**, dependencias **${a.dependencias_pendientes}**${deficitNote}.`;
      });

      const saturationSummary = topArea
        ? `\n\n**Qué te recomiendo hacer ahora:**\n- Priorizar **${topArea[0]}**, que concentra **${topArea[1].count}** actividad(es) en rojo con **${topArea[1].totalHours} h** combinadas.\n- Revisa las tareas con mayor déficit combinado arriba o abre el Copiloto en cada fila desde el Panel Operativo.`
        : '';

      return {
        reply:
          `Se identificaron **${listRes.total_alto_riesgo}** actividades en rojo con riesgo de incumplimiento (ordenadas por probabilidad descendente):\n\n` +
          `${lines.join('\n')}${saturationSummary}\n\n` +
          '_Referencia estadística basada en datos sintéticos para priorización preventiva del jefe de área._',
        responseId,
        toolsUsed,
        updatedFocus: nextAreaFocus,
        origin: 'LOCAL_ASSISTANT_FALLBACK',
      };
    }

    // 5. Consulta sobre una actividad específica:
    //    - Si hay código ACT-XXX explícito, SIEMPRE sobrescribe el foco anterior.
    //    - Si NO hay entidad explícita, usa el foco guardado ÚNICAMENTE en preguntas anafóricas de seguimiento.
    const isAnaphoricFollowUp =
      !hasExplicitEntity &&
      /\b(esa tarea|esa actividad|esta tarea|esta actividad|ese caso|este caso|plazo|aumento|aumentar|ampliar|ajustar|recomiend|qué hacer|que hacer|para él|para ella|para el|rescate|salvar|déficit|deficit|por qué|por que)\b/i.test(
        normalized,
      );

    const targetCode =
      activityCodeMatch?.[1]?.toUpperCase() ??
      (isAnaphoricFollowUp
        ? (prevFocus.focusedActivityCode ?? params.contextActivityCode ?? params.previousActivityCode ?? undefined)
        : undefined);

    if (targetCode) {
      toolsUsed.push('consultar_actividad_por_id');
      const result = await this.toolsService.consultarActividadPorId(targetCode);

      if (!result.encontrado || !result.actividad) {
        return {
          reply: `El código **${targetCode}** no existe en los registros actuales de actividades. No puedo estimar ni sugerir valores para un registro inexistente.`,
          responseId,
          toolsUsed,
          updatedFocus: prevFocus,
          origin: 'LOCAL_ASSISTANT_FALLBACK',
        };
      }

      const isActionPlanRequest =
        /\b(recomiend|ajustar primero|qué hacer|que hacer|acciones|mitigar|reducir|rescate|salvar|déficit|deficit|plan|seguimiento|plazo|aumento|aumentar|ampliar|esa tarea|esa actividad|para él|para ella|para el)\b/i.test(
          normalized,
        );

      return {
        reply: isActionPlanRequest
          ? this.buildRecommendationsReply(result)
          : this.buildActivityExplanationReply(result),
        responseId,
        toolsUsed,
        resolvedActivityId: result.actividad.id,
        updatedFocus: {
          focusedInternId: result.actividad.practicante_codigo,
          focusedActivityCode: result.actividad.codigo,
          focusedArea: result.actividad.area,
        },
        origin: 'LOCAL_ASSISTANT_FALLBACK',
      };
    }

    // 6. Respuesta orientativa general (sin inventar cifras)
    return {
      reply:
        'Soy **asistente-jys**, tu Copiloto de Planificación Preventiva en J&S Periféricos S.A.C. Puedo ayudarte con decisiones concretas respaldadas en PostgreSQL:\n\n' +
        '- Consultar los integrantes de un área (ej. *"¿Cuántos integrantes tiene Desarrollo y quiénes son?"*).\n' +
        '- Revisar la ficha y carga de un practicante por ID SENATI o GitHub (ej. *"Revisa la ficha del ID 1315586"*).\n' +
        '- Calcular el plan de rescate de una actividad (ej. *"Analiza ACT-101"*).',
      responseId,
      toolsUsed,
      updatedFocus: prevFocus,
      origin: 'LOCAL_ASSISTANT_FALLBACK',
    };
  }

  private buildActivityExplanationReply(result: ActivityToolResult): string {
    const a = result.actividad!;
    const p = a.prediccion;
    const esfuerzoPredicho = p?.esfuerzo_predicho_horas ?? a.esfuerzo_estimado_horas;
    const cargaCombinada = Number(
      (esfuerzoPredicho + a.carga_trabajo_horas).toFixed(1),
    );
    const deficitHoras = Number((cargaCombinada - a.plazo_horas).toFixed(1));
    const jornadasEfectivas = Number(
      (esfuerzoPredicho / Math.max(0.5, a.disponibilidad_horas_dia)).toFixed(1),
    );

    const factors: string[] = [];

    if (a.dependencias_pendientes > 0) {
      factors.push(
        `**Prioridad de desbloqueo:** registra **${a.dependencias_pendientes} dependencia(s) pendiente(s)** que deben liberarse antes de iniciar.`,
      );
    }
    if (deficitHoras > 0) {
      factors.push(
        `**Déficit de capacidad (+${deficitHoras} h):** la suma del esfuerzo predicho (**${esfuerzoPredicho} h**) más la carga simultánea (**${a.carga_trabajo_horas} h**) totaliza **${cargaCombinada} h**, superando el plazo disponible de **${a.plazo_horas} h**.`,
      );
    }
    factors.push(
      `**Jornada diaria real:** con una disponibilidad de **${a.disponibilidad_horas_dia} h/día**, completar los **${esfuerzoPredicho} h** predichos demandará aproximadamente **${jornadasEfectivas} jornadas efectivas**.`,
    );

    const isViable =
      (p ? p.incumple_plazo === 0 : true) &&
      deficitHoras <= 0 &&
      a.dependencias_pendientes === 0;

    if (isViable) {
      const holgura = Number((a.plazo_horas - esfuerzoPredicho).toFixed(1));
      factors.push(
        `**Confirmación de viabilidad:** la planificación actual es **viable sin requerir cambios**, con una holgura estimada de **${holgura} h** y sin bloqueos activos.`,
      );
    }

    const predBlock = p
      ? `- **Clasificación (\`incumple_plazo = ${p.incumple_plazo}\`):** ${p.incumple_plazo === 1 ? 'Riesgo de Incumplimiento' : 'Cumplimiento Esperado'} (**${Math.round(p.probabilidad_incumplimiento * 100)} %**).\n` +
        `- **Regresión (\`esfuerzo_real_horas\`):** **${p.esfuerzo_predicho_horas} h** predichas frente a **${a.esfuerzo_estimado_horas} h** estimadas inicialmente y **${a.plazo_horas} h** de plazo laborable.\n`
      : '- Esta actividad aún no tiene una predicción registrada.\n';

    return (
      `Diagnóstico operativo de **${a.codigo} — ${a.titulo}** (${a.area} · ${a.complejidad}):\n\n` +
      `${predBlock}\n` +
      `**Evaluación cuantitativa de los 8 predictores:**\n` +
      `${factors.map((f) => `- ${f}`).join('\n')}\n\n` +
      '_Nota: Referencia estadística de solo lectura basada en datos sintéticos para apoyar al jefe de área; no evalúa personas._'
    );
  }

  private buildRecommendationsReply(result: ActivityToolResult): string {
    const a = result.actividad!;
    const p = a.prediccion;
    const esfuerzoPredicho = p?.esfuerzo_predicho_horas ?? a.esfuerzo_estimado_horas;
    const cargaCombinada = Number(
      (esfuerzoPredicho + a.carga_trabajo_horas).toFixed(1),
    );
    const deficitHoras = Number((cargaCombinada - a.plazo_horas).toFixed(1));
    const brechaSoloTarea = Number(
      (esfuerzoPredicho - a.plazo_horas).toFixed(1),
    );
    const jornadasEfectivas = Number(
      (esfuerzoPredicho / Math.max(0.5, a.disponibilidad_horas_dia)).toFixed(1),
    );

    const actions: string[] = [];

    // Regla 1: Prioridad de desbloqueo
    if (a.dependencias_pendientes > 0) {
      actions.push(
        `**${actions.length + 1}. Prioridad de desbloqueo:** gestionar y liberar las **${a.dependencias_pendientes} dependencia(s) pendiente(s)** antes de iniciar la ejecución para evitar tiempos muertos.`,
      );
    }

    // Regla 2: Cálculo exacto de déficit de horas
    if (deficitHoras > 0) {
      const horasAReasignar = Math.min(a.carga_trabajo_horas, deficitHoras);
      const plazoAdicional = Math.max(
        0,
        Number((deficitHoras - horasAReasignar).toFixed(1)),
      );

      if (a.carga_trabajo_horas > 0 && plazoAdicional > 0) {
        actions.push(
          `**${actions.length + 1}. Cubrir déficit de ${deficitHoras} h:** el esfuerzo predicho (**${esfuerzoPredicho} h**) más la carga paralela (**${a.carga_trabajo_horas} h**) suma **${cargaCombinada} h** frente a **${a.plazo_horas} h** de plazo. Se sugiere redistribuir **${horasAReasignar} h** de carga paralela y ampliar el plazo en al menos **+${plazoAdicional} h** (o ampliar **+${deficitHoras} h** en total si no se redistribuye).`,
        );
      } else if (a.carga_trabajo_horas > 0) {
        actions.push(
          `**${actions.length + 1}. Cubrir déficit de ${deficitHoras} h:** redistribuir **${horasAReasignar} h** de las **${a.carga_trabajo_horas} h** de carga simultánea, o bien ampliar el plazo disponible en **+${deficitHoras} h**.`,
        );
      } else {
        actions.push(
          `**${actions.length + 1}. Ampliar plazo en +${deficitHoras} h:** el esfuerzo real predicho (**${esfuerzoPredicho} h**) supera por **${brechaSoloTarea} h** el plazo disponible (**${a.plazo_horas} h**); conviene extender el plazo o dividir el entregable.`,
        );
      }
    }

    // Regla 3: Ajuste por jornada diaria
    if (a.disponibilidad_horas_dia <= 5 || deficitHoras > 0) {
      actions.push(
        `**${actions.length + 1}. Planificación por jornada diaria:** con una disponibilidad de **${a.disponibilidad_horas_dia} h/día**, completar los **${esfuerzoPredicho} h** predichos requerirá **${jornadasEfectivas} jornadas efectivas reales** (agendar revisión intermedia al 50 % del avance).`,
      );
    }

    // Regla 4: Confirmación de viabilidad
    if (
      deficitHoras <= 0 &&
      a.dependencias_pendientes === 0 &&
      (p ? p.incumple_plazo === 0 : true)
    ) {
      const holgura = Number((a.plazo_horas - cargaCombinada).toFixed(1));
      return (
        `Plan preventivo para **${a.codigo} — ${a.titulo}** (${a.area}):\n\n` +
        `- **Confirmación de viabilidad:** la planificación actual es **viable sin requerir cambios**. El esfuerzo predicho (**${esfuerzoPredicho} h**) más la carga paralela (**${a.carga_trabajo_horas} h**) cabe con una holgura de **${holgura} h** dentro del plazo de **${a.plazo_horas} h**, sin dependencias bloqueantes.\n` +
        `- **Jornadas estimadas:** con **${a.disponibilidad_horas_dia} h/día**, la ejecución tomará aproximadamente **${jornadasEfectivas} jornadas efectivas**.\n\n` +
        '_Recordatorio: Recomendación orientativa de solo lectura. No se ha modificado ningún registro en la base de datos._'
      );
    }

    const brechaEstimado = Number(
      (esfuerzoPredicho - a.esfuerzo_estimado_horas).toFixed(1),
    );
    const brechaTexto =
      brechaEstimado >= 0 ? `+${brechaEstimado} h` : `${brechaEstimado} h`;

    return (
      `Plan de rescate sugerido para **${a.codigo} — ${a.titulo}** (${a.area} · ${a.complejidad}):\n` +
      `Estimado inicial: **${a.esfuerzo_estimado_horas} h** · Predicho real: **${esfuerzoPredicho} h** (${brechaTexto}) · Plazo: **${a.plazo_horas} h**\n\n` +
      `**Qué te recomiendo hacer ahora:**\n` +
      `${actions.join('\n')}\n\n` +
      '_Recordatorio: Estas son recomendaciones orientativas de solo lectura. No se ha modificado ningún plazo ni asignación en PostgreSQL; la decisión final corresponde al jefe de área._'
    );
  }
}
