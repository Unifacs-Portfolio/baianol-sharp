import { register } from 'node:module'

// Registra o hook de .bs para que `node --import <register> arquivo.bs` funcione.
register(new URL('./loader.js', import.meta.url))
