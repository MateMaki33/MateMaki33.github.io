# 🚑 MADRESCUE 112(Emergencias Madrid)

¡Bienvenido a la **MADRESCUE 112(Emergencias Madrid)**, una herramienta esencial y rápida para los profesionales de emergencias sanitarias! Esta aplicación, desarrollada con la velocidad de **Astro** y la interactividad de **Vue.js**, te ofrece un acceso instantáneo a información crucial y calculadoras para el día a día en la Comunidad de Madrid.

---

## ✨ Características Destacadas

* **Códigos de Emergencia**: Acceso rápido a protocolos y directrices para situaciones críticas como:
    * **Código Ictus**: Manejo y criterios de activación.
    * **Código Infarto**: Protocolos de actuación en síndrome coronario agudo.
    * **Sepsis**: Identificación temprana y manejo inicial.
    * **Trauma**: Pautas de atención al paciente politraumatizado.
* **Calculadoras**: Glasgow (GCS-P), Madrid-DIRECT, NEWS2, qSOFA, RTS, índice de shock, fluidos del quemado, % SCQ Lund-Browder, peso y dosis pediátricas, ITP, código PPT y perfusiones (dosis ↔ ml/h).
* **Cronómetro PCR** con dosis pediátricas por peso, **triaje START** con recuento de víctimas y **vademécum**.
* **Funciona sin conexión** e instalable en el móvil.
* **Interfaz Intuitiva**: Diseño limpio y enfocado en la usabilidad para acceder a la información de forma eficiente.
* **Tecnología Moderna**: Construida con **Astro** para un rendimiento ultrarrápido y **Vue.js** para componentes interactivos y dinámicos.

---

## 🛠️ Tecnologías Utilizadas

* **Astro**: El framework web todo en uno para construir sitios web de contenido rápido.
* **Vue.js**: Un framework progresivo para la construcción de interfaces de usuario.
* **HTML5 & CSS3**: Para la estructura y estilos visuales.
* **JavaScript**: La lógica interactiva de la aplicación.
* **Recursos Gratuitos**: Iconos, fuentes y elementos gráficos obtenidos de librerías de acceso libre para embellecer la interfaz y mejorar la experiencia de usuario.

---
## 🔧 Estructura y cómo añadir contenido

* **Códigos**: `src/data/codigos.ts` (portada y menú) + datos en `src/collections/*.json` + página en `src/components/*Component.astro` (secciones plegables con `ui/Acc.astro`).
* **Calculadoras**: registrar en `src/data/escalas.ts` (grupo, descripción, palabras clave), crear el componente en `src/components/calculators/` usando los bloques de `src/components/calc/` (`CalcShell`, `OptionGroup`, `CheckTile`, `NumField`, `ResultPanel`) y añadir la línea en `src/pages/escalas/[id].astro`.
* **Herramientas**: `src/data/tools.ts`.
* **Offline**: `integrations/offline.mjs` genera `sw.js` en cada build con todas las páginas precacheadas. Instalable como app (manifest en `public/`).

## 👨‍💻 Autor

Desarrollado con dedicación por **José Luis Díaz**.

---

## 📜 Licencia

Este proyecto está bajo la **Licencia Pública General de GNU (GNU GPL)**. Esto significa que eres libre de usar, estudiar, compartir y mejorar este software bajo las mismas condiciones. Para más detalles, consulta el archivo `LICENSE` en el repositorio o visita el sitio web oficial de GNU.

---

¡Esperamos que esta herramienta te sea de gran utilidad en tu valiosa labor profesional!
