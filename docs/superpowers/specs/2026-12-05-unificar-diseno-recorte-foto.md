# Diseño: unificar el recorte de foto con el editor de firma

- **Intención:** Cuando se abre “Recortar foto” desde Firma Digital, presentar la imagen en la misma superficie y lenguaje visual de “Editar Firma Digital” (el editor que abre el lápiz), para que ambas pantallas se sientan parte del mismo flujo.
- **Alcance:** Ajustar el diálogo de recorte en `firma-docente.js` y sus estilos en `firma-docente.css`; conservar selección del área, controles de transformación, vista previa y acciones existentes.
- **Enfoques considerados:** (1) Cambiar solo colores; deja distintas estructuras y jerarquías. (2) Adoptar la estructura visual del editor y conservar las herramientas específicas de recorte; elegido porque cumple “el mismo diseño” con el menor cambio funcional. (3) Rehacer el flujo de recorte completo; amplía el alcance sin que se haya pedido.
- **Límites:** No alterar cómo se procesa o guarda la foto ni el comportamiento de los controles.
- **Verificación:** Revisar los estados de recorte y edición en tamaños de escritorio y móvil; ejecutar el detector visual sobre los archivos modificados.
