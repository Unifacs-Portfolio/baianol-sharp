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
  apps/organizador/          Organizador de Treino (app.js + gym.css, sobre o ds.css)
```

- Cada app define só o acento via `data-app` no `<body>` (`macros`, `bora`, `gym`).
- Os JS originais dos apps de nutrição não foram editados; os `*-ui.js` / `bora-charts.js` são aditivos e podem ser removidos sem quebrar nada.
- O Organizador de Treino usa só os tokens e controles do `ds.css` (sem CSS ou ícone próprios de marca); o layout específico fica em `gym.css`.
- Rodar: `npm start` e abrir http://localhost:3000
