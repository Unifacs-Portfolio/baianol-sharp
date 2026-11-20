import { basename, dirname, relative, resolve } from 'node:path'

/** Calcula onde o bsc deve gravar o JavaScript gerado para um arquivo .bs. */
export function caminhoSaida(entrada, opcoes, config) {
    const entradaAbsoluta = resolve(entrada)

    if (opcoes.saida) return resolve(opcoes.saida)

    const outDir = opcoes.outDir ?? config.compilerOptions.outDir
    if (!outDir) return entradaAbsoluta.replace(/\.bs$/i, '.js')

    const rootDir = opcoes.rootDir ?? config.compilerOptions.rootDir
    const base = rootDir ? resolve(config.diretorio, rootDir) : config.diretorio

    let relativo = relative(base, entradaAbsoluta)
    if (relativo.startsWith('..')) relativo = basename(entradaAbsoluta)

    return resolve(config.diretorio, outDir, relativo.replace(/\.bs$/i, '.js'))
}
