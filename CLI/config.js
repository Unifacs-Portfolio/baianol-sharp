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

/** Remove comentários de um JSON com comentários (mesmo formato do tsconfig.json). */
function removerComentarios(texto) {
    let resultado = ''
    let emString = false
    let escapado = false
    let emLinha = false
    let emBloco = false

    for (let i = 0; i < texto.length; i++) {
        const atual = texto[i]
        const proximo = texto[i + 1]

        if (emLinha) {
            if (atual === '\n') {
                emLinha = false
                resultado += atual
            }
            continue
        }

        if (emBloco) {
            if (atual === '*' && proximo === '/') {
                emBloco = false
                i++
            }
            continue
        }

        if (emString) {
            resultado += atual
            if (escapado) escapado = false
            else if (atual === '\\') escapado = true
            else if (atual === '"') emString = false
            continue
        }

        if (atual === '"') {
            emString = true
            resultado += atual
        } else if (atual === '/' && proximo === '/') {
            emLinha = true
            i++
        } else if (atual === '/' && proximo === '*') {
            emBloco = true
            i++
        } else {
            resultado += atual
        }
    }

    return resultado
}

/** Remove vírgulas depois do último item de objetos/arrays. */
function removerVirgulasFinais(texto) {
    let resultado = ''
    let emString = false
    let escapado = false

    for (let i = 0; i < texto.length; i++) {
        const atual = texto[i]

        if (emString) {
            resultado += atual
            if (escapado) escapado = false
            else if (atual === '\\') escapado = true
            else if (atual === '"') emString = false
            continue
        }

        if (atual === '"') {
            emString = true
            resultado += atual
            continue
        }

        if (atual === ',') {
            let j = i + 1
            while (j < texto.length && /\s/.test(texto[j])) j++
            if (texto[j] === '}' || texto[j] === ']') continue
        }

        resultado += atual
    }

    return resultado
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
 * Lê o bsconfig.json (procurando a partir de `diretorioInicial`, como o tsc faz)
 * e devolve uma configuração normalizada.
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
        dados = JSON.parse(removerVirgulasFinais(removerComentarios(conteudo)))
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
