import { readFile, stat } from 'node:fs/promises'
import { dirname, extname, join, resolve } from 'node:path'

const NOME_CONFIG = 'bsconfig.json'

async function existe(caminho) {
    try {
        await stat(caminho)
        return true
    } catch {
        return false
    }
}

async function encontrarConfig(diretorioInicial) {
    let diretorio = resolve(diretorioInicial)

    while (true) {
        const candidato = join(diretorio, NOME_CONFIG)
        if (await existe(candidato)) return candidato

        const pai = dirname(diretorio)
        if (pai === diretorio) return undefined
        diretorio = pai
    }
}

async function resolverCaminhoConfig(projeto, diretorioInicial) {
    if (!projeto) return encontrarConfig(diretorioInicial)

    const alvo = resolve(diretorioInicial, projeto)
    if (extname(alvo)) return alvo
    return join(alvo, NOME_CONFIG)
}

/**
 * Lê o bsconfig.json (procurando a partir de `diretorioInicial`) e devolve
 * uma configuração normalizada. O arquivo é JSON válido, sem comentários.
 */
export async function carregarConfiguracao({ projeto, diretorioInicial = process.cwd() } = {}) {
    const caminho = await resolverCaminhoConfig(projeto, diretorioInicial)

    if (!caminho) {
        return {
            caminho: undefined,
            diretorio: resolve(diretorioInicial),
            compilerOptions: {},
            arquivos: []
        }
    }

    let conteudo
    try {
        conteudo = await readFile(caminho, 'utf8')
    } catch (erro) {
        throw new Error(`não foi possível ler ${caminho}: ${erro.message}`)
    }

    let dados
    try {
        dados = JSON.parse(conteudo)
    } catch (erro) {
        throw new Error(`${caminho} é inválido: ${erro.message}`)
    }

    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
        throw new Error(`${caminho} deve conter um objeto JSON`)
    }

    const compilerOptions = dados.compilerOptions ?? {}
    if (typeof compilerOptions !== 'object' || Array.isArray(compilerOptions)) {
        throw new Error(`${caminho}: "compilerOptions" deve ser um objeto`)
    }

    const diretorio = dirname(caminho)
    const arquivos = Array.isArray(dados.files)
        ? dados.files.map((arquivo) => resolve(diretorio, arquivo))
        : []

    return { caminho, diretorio, compilerOptions, arquivos }
}
