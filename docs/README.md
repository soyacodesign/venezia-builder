# Documentación de Venezia Builder

Esta carpeta contiene la documentación pública y la documentación operativa del proyecto.

## Orden de lectura para un agente nuevo

1. `../AGENTS.md` — contrato operativo, frontera con ACO Kontrol y reglas de trabajo.
2. `../STATUS.md` — estado actual, bloqueos y próximos pasos.
3. `audit/2026-12-13-venezia-review.md` — evidencia de la auditoría inicial.
4. `../specs/roadmap-0.2.md` — fases, tareas y criterios de salida.
5. `adr/` — decisiones tomadas y pendientes.
6. `integration/acokontrol-fit.md` — análisis de ACO como futuro consumidor; **parked**, no es una tarea actual.
7. `../PLAYBOOK.md` — arquitectura e invariantes.

## Mapa

| Documento | Función |
|---|---|
| `audit/2026-12-13-venezia-review.md` | Evidencia de comandos, hallazgos y comparación con Kriflow |
| `adr/0001-zero-kb-and-islands.md` | Decisión pendiente: 0 KB absoluto o 0 KB + islas |
| `adr/0002-venezia-acokontrol-boundary.md` | Proyectos separados; integración futura por paquete/adaptador |
| `adr/0003-page-model-and-storage.md` | Propuesta de `PageDocument` y repositorio para multi-página/ACO |
| `integration/acokontrol-fit.md` | Análisis de brechas y piloto futuro en ACO |

## Reglas documentales

- La documentación vive en el repo; el chat no es fuente de verdad.
- La auditoría es evidencia, no backlog.
- El roadmap es la única fuente de tareas.
- Las ADR registran decisiones; no se implementan sin aprobación cuando tocan arquitectura cerrada.
- `STATUS.md` es el handoff vivo y se actualiza al cierre de cada sesión.
- No se duplica el `PLAYBOOK.md`; se enlaza.
