# Baianol-

## Estrutura e design system

```
public/
  index.html                 Hub (menu inicial)
  assets/css/ds.css          Tokens, tema claro/escuro, controles, movimento (compartilhado)
  assets/css/hub.css         Estilos do hub
  assets/js/ds.js            Tema, ripple e transição de página (aditivo)
  apps/macrosNutri/          Calculadora de macros  (MacroCalculator.js original)
  apps/diarioNutri/          Diário nutricional     (app.js + data/ originais)
  apps/organizador/          Organizador de Treinos (script.js original)
```

- Cada app define só o acento via `data-app` no `<body>` (`macros`, `bora`, `gym`).
- Os JS originais não foram editados; os `*-ui.js` / `bora-charts.js` são aditivos e podem ser removidos sem quebrar nada.
- Rodar: `npm start` e abrir http://localhost:3000
