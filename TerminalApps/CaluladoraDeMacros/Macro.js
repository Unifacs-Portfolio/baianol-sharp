var stdin, stdout, estado, altura, peso, tmp;

// ======================
// Funções matemáticas
// ======================

function maximo(a, b) {
    var maior;
    maior = b;

    if (a > b) {
        maior = a;
    }

    return maior;
}

function arredondar(valor) {
    var resto, inteiro;
    resto = valor % 1;
    inteiro = valor - resto;

    if (resto >= 0.5) {
        inteiro = inteiro + 1;
    }

    return inteiro;
}

function arredondarUmaCasa(valor) {
    var escalado, arredondado, resultado;
    escalado = valor * 10;
    arredondado = arredondar(escalado);
    resultado = arredondado / 10;

    return resultado;
}

// =============================
// Cálculos de Macronutrientes
// =============================

function mapearObjetivo(opcao) {
    var objetivo;
    objetivo = null;

    if (opcao === '1') {
        objetivo = 'perda';
    } else if (opcao === '2') {
        objetivo = 'manutencao';
    } else if (opcao === '3') {
        objetivo = 'ganho';
    }

    return objetivo;
}

function calcularCaloriaAlvo(caloriasBase, objetivo) {
    var reduzida, alvo;
    alvo = caloriasBase;

    if (objetivo === 'perda') {
        reduzida = caloriasBase - 300;
        alvo = maximo(1200, reduzida);
    } else if (objetivo === 'ganho') {
        alvo = caloriasBase + 300;
    }

    return alvo;
}

function obterDescricaoObjetivo(objetivo) {
    var descricao;
    descricao = '';

    if (objetivo === 'perda') {
        descricao = 'perda de peso';
    } else if (objetivo === 'manutencao') {
        descricao = 'manutenção de peso';
    } else if (objetivo === 'ganho') {
        descricao = 'ganho de peso';
    }

    return descricao;
}

function obterPctProteina(objetivo) {
    var pct;
    pct = 0.30;

    if (objetivo === 'ganho') {
        pct = 0.25;
    }

    return pct;
}

function obterPctCarbo(objetivo) {
    var pct;
    pct = 0.45;

    if (objetivo === 'ganho') {
        pct = 0.55;
    }

    return pct;
}

function obterPctGordura(objetivo) {
    var pct;
    pct = 0.25;

    if (objetivo === 'ganho') {
        pct = 0.20;
    }

    return pct;
}

function calcularAgua(pesoAtual, objetivo) {
    var aguaBruta, agua;
    aguaBruta = pesoAtual * 0.035;

    if (objetivo === 'ganho') {
        aguaBruta = pesoAtual * 0.04;
    }

    agua = arredondarUmaCasa(aguaBruta);
    return agua;
}

function calcularMacroGramas(caloriaAlvo, porcentagem, kcalPorGrama) {
    var caloriasMacro, gramasBrutas, gramas;
    caloriasMacro = caloriaAlvo * porcentagem;
    gramasBrutas = caloriasMacro / kcalPorGrama;
    gramas = arredondar(gramasBrutas);

    return gramas;
}

// =======================
// Exibição no Terminal
// =======================

function mostrarMenuObjetivos() {
    var log;
    log = console.log('\nObjetivos disponíveis:');
    log = console.log('1. Perda de peso');
    log = console.log('2. Manutenção de peso');
    log = console.log('3. Ganho de peso');
}

function mostrarMenuDecisao() {
    var log;
    log = console.log('O que deseja fazer agora?');
    log = console.log('1. Ver macros para outro objetivo');
    log = console.log('2. Fazer um cálculo totalmente novo');
    log = console.log('3. Sair');
    log = console.log('\n----------------------------------------\n');
}

function exibirPlano(alturaAtual, pesoAtual, objetivoAtual) {
    var caloriasBase, caloriaAlvo, descricao;
    var pctProteina, pctCarbo, pctGordura;
    var proteina, carbo, gordura, agua, log;

    caloriasBase = pesoAtual * 30;
    caloriaAlvo = calcularCaloriaAlvo(caloriasBase, objetivoAtual);
    descricao = obterDescricaoObjetivo(objetivoAtual);

    pctProteina = obterPctProteina(objetivoAtual);
    pctCarbo = obterPctCarbo(objetivoAtual);
    pctGordura = obterPctGordura(objetivoAtual);

    proteina = calcularMacroGramas(caloriaAlvo, pctProteina, 4);
    carbo = calcularMacroGramas(caloriaAlvo, pctCarbo, 4);
    gordura = calcularMacroGramas(caloriaAlvo, pctGordura, 9);
    agua = calcularAgua(pesoAtual, objetivoAtual);

    log = console.log('\n----------------------------------------\n');
    log = console.log('Com', pesoAtual, 'kg e', alturaAtual, 'cm, sua meta é:', descricao);
    log = console.log('\n----------------------------------------\n');
    log = console.log('--- SEU PLANO DIÁRIO ---');
    log = console.log('Proteínas:   ', proteina, 'g');
    log = console.log('Carboidratos:', carbo, 'g');
    log = console.log('Gorduras:    ', gordura, 'g');
    log = console.log('Água:        ', agua, 'L\n');
    log = console.log('\n----------------------------------------\n');
}

// ===================
// Fluxo Interativo
// ===================

function tratarEntrada(entrada) {
    var texto, valor, invalido, objetivo, log;

    texto = entrada.trim();

    if (estado === 1) {
        valor = Number(texto);
        invalido = isNaN(valor);

        if (texto === '' || invalido === true || valor < 100 || valor > 250) {
            log = console.log('Erro: Digite uma altura válida entre 100 e 250 cm.');
            log = stdout.write('Qual é a sua altura? (cm): ');
        } else {
            altura = valor;
            estado = 2;
            log = stdout.write('Qual é o seu peso? (kg): ');
        }
    } else if (estado === 2) {
        valor = Number(texto);
        invalido = isNaN(valor);

        if (texto === '' || invalido === true || valor < 20 || valor > 300) {
            log = console.log('Erro: Digite um peso válido entre 20 e 300 kg.');
            log = stdout.write('Qual é o seu peso? (kg): ');
        } else {
            peso = valor;
            estado = 3;
            log = mostrarMenuObjetivos();
            log = stdout.write('Escolha o número do seu objetivo (1/2/3): ');
        }
    } else if (estado === 3) {
        objetivo = mapearObjetivo(texto);

        if (objetivo === null) {
            log = console.log('Erro: Selecione um objetivo válido.');
            log = stdout.write('Escolha o número do seu objetivo (1/2/3): ');
        } else {
            log = console.log('\nCalculando...\n');
            log = exibirPlano(altura, peso, objetivo);
            log = mostrarMenuDecisao();
            estado = 4;
            log = stdout.write('\nEscolha uma opção (1/2/3): ');
        }
    } else if (estado === 4) {
        if (texto === '1') {
            log = console.log('\n----------------------------------------');
            estado = 3;
            log = mostrarMenuObjetivos();
            log = stdout.write('Escolha o número do seu objetivo (1/2/3): ');
        } else if (texto === '2') {
            log = console.log('\n----------------------------------------\n');
            estado = 1;
            log = stdout.write('Qual é a sua altura? (cm): ');
        } else {
            log = console.log('\nEncerrando a calculadora. Até mais!\n');
            log = stdin.pause();
        }
    }
}

function iniciarCLI() {
    var log;

    stdin = process.stdin;
    stdout = process.stdout;
    log = stdin.setEncoding('utf8');

    log = console.log('\n=== Calculadora de Macronutrientes CLI ===');
    log = console.log('\n----------------------------------------\n');

    estado = 1;
    log = stdout.write('Qual é a sua altura? (cm): ');
    log = stdin.on('data', tratarEntrada);
}

tmp = iniciarCLI();