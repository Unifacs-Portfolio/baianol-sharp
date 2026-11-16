const readline = require('readline');
const fs = require('fs');
const path = require('path');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function perguntar(pergunta) {
    return new Promise(resolve => rl.question(pergunta, resolve));
}

function calcularMacroGramas(caloriaObjetivo, porcentagemMacro) {
    const proteinaCal = caloriaObjetivo * porcentagemMacro.proteina;
    const carboidratoCal = caloriaObjetivo * porcentagemMacro.carbo;
    const gorduraCal = caloriaObjetivo * porcentagemMacro.gordura;

    return {
        proteina: proteinaCal / 4,
        carbo: carboidratoCal / 4,
        gordura: gorduraCal / 9,
    };
}

function calcularMacro(altura, peso, objetivo) {
    const caloriasBase = peso * 30;
    
    const mapaObjetivo = {
        perda: {
            caloriaAlvo: Math.max(1200, caloriasBase - 300),
            descricao: 'perda de peso',
            macros: { proteina: 0.30, carbo: 0.45, gordura: 0.25 },
            agua: peso * 0.035,
        },
        manutencao: {
            caloriaAlvo: caloriasBase,
            descricao: 'manutenção de peso',
            macros: { proteina: 0.30, carbo: 0.45, gordura: 0.25 },
            agua: peso * 0.035,
        },
        ganho: {
            caloriaAlvo: caloriasBase + 300,
            descricao: 'ganho de peso',
            macros: { proteina: 0.25, carbo: 0.55, gordura: 0.20 },
            agua: peso * 0.04,
        }
    };

    const ObjetivoEscolhido = mapaObjetivo[objetivo];
    const { proteina, carbo, gordura } = calcularMacroGramas(ObjetivoEscolhido.caloriaAlvo, ObjetivoEscolhido.macros);

    return {
        proteina: Math.round(proteina),
        carbo: Math.round(carbo),
        gordura: Math.round(gordura),
        agua: (ObjetivoEscolhido.agua).toFixed(1),
        descricaoObjetivo: ObjetivoEscolhido.descricao,
    };
}

async function iniciarCLI() {
    console.log('\n=== Calculadora de Macronutrientes CLI ===');

    let rodando = true; // Controla o loop principal

    while (rodando) {
        console.log('\n----------------------------------------\n');
        
        let altura = +(await perguntar('Qual é a sua altura? (cm): '));
        if (!altura || altura < 100 || altura > 250) {
            console.log('Erro: Digite uma altura válida entre 100 e 250 cm.');
            continue;
        }

        let peso = +(await perguntar('Qual é o seu peso? (kg): '));
        if (!peso || peso < 20 || peso > 300) {
            console.log('Erro: Digite um peso válido entre 20 e 300 kg.');
            continue;
        }

        let mantendoDados = true; // Controla o loop interno (mesmo peso/altura)
        
        while (mantendoDados) {
            console.log('\nObjetivos disponíveis:');
            console.log('1. Perda de peso');
            console.log('2. Manutenção de peso');
            console.log('3. Ganho de peso');
            
            let objetivoInput = await perguntar('Escolha o número do seu objetivo (1/2/3): ');
            const opcoesObjetivo = { '1': 'perda', '2': 'manutencao', '3': 'ganho' };
            const objetivo = opcoesObjetivo[objetivoInput.trim()];

            if (!objetivo) {
                console.log('Erro: Selecione um objetivo válido.');
                continue; 
            }

            console.log('\nCalculando...\n');

            const resultado = calcularMacro(altura, peso, objetivo);
            const entrada = { altura, peso, objetivo };

            console.log('\n----------------------------------------\n');
            console.log(`Com ${peso} kg e ${altura} cm, sua meta é ${resultado.descricaoObjetivo}.`);
            console.log('\n----------------------------------------\n');
            console.log('--- SEU PLANO DIÁRIO ---');
            console.log(`Proteínas:    ${resultado.proteina} g`);
            console.log(`Carboidratos: ${resultado.carbo} g`);
            console.log(`Gorduras:     ${resultado.gordura} g`);
            console.log(`Água:         ${resultado.agua} L\n`);
            console.log('\n----------------------------------------\n');
            //Menu de Decisões
            console.log('O que deseja fazer agora?');
            console.log('1. Ver macros para outro objetivo');
            console.log('2. Fazer um cálculo totalmente novo');
            console.log('3. Sair');
            console.log('\n----------------------------------------\n');
            
            let proximoPasso = await perguntar('\nEscolha uma opção (1/2/3): ');
            
            if (proximoPasso.trim() === '1') {
                console.log('\n----------------------------------------');
            } else if (proximoPasso.trim() === '2') {
                mantendoDados = false; 
            } else {
                console.log('\nEncerrando a calculadora. Até mais!\n');
                mantendoDados = false;
                rodando = false;
            }
        }
    }
    rl.close();
}
iniciarCLI();