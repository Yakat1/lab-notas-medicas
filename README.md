# NotaMed · Redactor Clínico Inteligente

Aplicación web móvil (PWA) para redactar notas clínicas y presentaciones de pacientes de forma rápida desde el celular.

## Funciones principales

- **Datos básicos del paciente:** edad, sexo (con concordancia automática de género), forma de ingreso, motivo de consulta y signos vitales opcionales.
- **Puntos interactivos (Sí / No / Personalizables):** soporte, estado general, antecedentes, síntomas y plan, con botón positivo y negativo en un toque, atajo *Negar APP comunes* y creación/edición de puntos propios.
- **Mapa corporal interactivo (Frente y Espalda):** selección de regiones anatómicas con registro de trauma, heridas, dolor, severidad, subzonas y notas libres.
- **Redactor inteligente:** formato **Narrativa** o **Estructurada**, edición manual libre, copiado rápido, compartir, dictado por voz (en navegadores compatibles) e historial local del turno.

## Uso local

```bash
npm install
npm run dev
```

## Despliegue en GitHub Pages

El proyecto incluye el workflow [deploy.yml](.github/workflows/deploy.yml) configurado con `base: './'` para publicar automáticamente en GitHub Pages al hacer `push` a la rama `main`:

1. Sube el repositorio a GitHub.
2. En **Settings → Pages → Build and deployment**, selecciona **Source: GitHub Actions**.
3. Al completar el workflow, abre la URL publicada desde el celular y usa **Agregar a pantalla de inicio** para instalarla como app.
