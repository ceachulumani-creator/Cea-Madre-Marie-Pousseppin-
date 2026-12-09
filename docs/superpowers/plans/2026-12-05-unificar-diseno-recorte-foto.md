# Unificar diseño del recorte de foto Implementation Plan

> **For agentic workers:** Execute this plan inline in the current session.

**Goal:** Hacer que la interfaz de recorte de fotos use la superficie y jerarquía visual de “Editar Firma Digital”.

**Architecture:** Mantener el diálogo y las funciones actuales de `firma-foto.js`; modificar su CSS específico para alinearlo al lienzo azul y controles del editor existente.

**Tech Stack:** HTML generado con JavaScript y CSS del proyecto.

**Spec:** `docs/superpowers/specs/2026-12-05-unificar-diseno-recorte-foto.md`

## Global Constraints

- Conservar selección del área, controles de transformación, vista previa y acciones existentes.
- No cambiar procesamiento ni guardado de foto.

## Review Focus

- El recuadro de recorte y sus controles siguen visibles y utilizables sobre el lienzo azul.
- En móvil la imagen permanece dentro del diálogo y conserva controles táctiles.

---

### Task 1: Alinear la presentación del recorte

**Files:**
- Modify: `firma-docente.css`
- Reference: `firma-foto.js` y estilos de `#editor-firma-digital`

**Interfaces:** Sin cambios de interfaz JavaScript.

- [ ] Sustituir el estilo de escenario independiente por un lienzo coherente con el editor azul, compartir sus radios, bordes, escala y jerarquía, y preservar las dimensiones responsivas de la foto.
- [ ] Ajustar borde/selección y ayuda del recorte para que sean legibles en el lienzo.
- [ ] Revisar el diff y ejecutar el detector visual en el CSS cambiado.
