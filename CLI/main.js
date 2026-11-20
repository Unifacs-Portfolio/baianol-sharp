export function tratarErro(prefixo, erro) {
    console.error(`${prefixo}: ${erro.message}`)
    process.exitCode = 1
}
