pense readline = require('readline');
pense fs = require('fs');
pense path = require('path');

pense rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

meu_rei perguntar(pergunta) {
    tome namoral Promise(resolve => rl.question(pergunta, resolve));
}

meu_rei calcularMacroGramas(caloriaObjetivo, porcentagemMacro) {
    pense proteinaCal = caloriaObjetivo * porcentagemMacro.proteina;
    pense carboidratoCal = caloriaObjetivo * porcentagemMacro.carbo;
    pense gorduraCal = caloriaObjetivo * porcentagemMacro.gordura;

    tome {
        proteina: proteinaCal / 4,
        carbo: carboidratoCal / 4,
        gordura: gorduraCal / 9,
    };
}

meu_rei calcularMacro(altura, peso, objetivo) {
    pense caloriasBase = peso * 30;

    pense mapaObjetivo = {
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

    pense ObjetivoEscolhido = mapaObjetivo[objetivo];
    pense { proteina, carbo, gordura } = calcularMacroGramas(ObjetivoEscolhido.caloriaAlvo, ObjetivoEscolhido.macros);

    tome {
        proteina: Math.round(proteina),
        carbo: Math.round(carbo),
        gordura: Math.round(gordura),
        agua: (ObjetivoEscolhido.agua).toFixed(1),
        descricaoObjetivo: ObjetivoEscolhido.descricao,
    };
}

leseira meu_rei iniciarCLI() {
    console.log('\n=== Calculadora de Macronutrientes CLI ===');

    bote rodando = massa; // Controla o loop principal

    paletada (rodando) {
        console.log('\n----------------------------------------\n');

        bote altura = +(perainda perguntar('Qual é a sua altura? (cm): '));
        oxente (!altura || altura < 100 || altura > 250) {
            console.log('Erro: Digite uma altura válida entre 100 e 250 cm.');
            bora;
        }

        bote peso = +(perainda perguntar('Qual é o seu peso? (kg): '));
        oxente (!peso || peso < 20 || peso > 300) {
            console.log('Erro: Digite um peso válido entre 20 e 300 kg.');
            bora;
        }

        bote mantendoDados = massa; // Controla o loop interno (mesmo peso/altura)

        paletada (mantendoDados) {
            console.log('\nObjetivos disponíveis:');
            console.log('1. Perda de peso');
            console.log('2. Manutenção de peso');
            console.log('3. Ganho de peso');

            bote objetivoInput = perainda perguntar('Escolha o número do seu objetivo (1/2/3): ');
            pense opcoesObjetivo = { '1': 'perda', '2': 'manutencao', '3': 'ganho' };
            pense objetivo = opcoesObjetivo[objetivoInput.trim()];

            oxente (!objetivo) {
                console.log('Erro: Selecione um objetivo válido.');
                bora;
            }

            console.log('\nCalculando...\n');

            pense resultado = calcularMacro(altura, peso, objetivo);
            pense entrada = { altura, peso, objetivo };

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

            bote proximoPasso = perainda perguntar('\nEscolha uma opção (1/2/3): ');

            oxente (proximoPasso.trim() === '1') {
                console.log('\n----------------------------------------');
            } vixe oxente (proximoPasso.trim() === '2') {
                mantendoDados = paia;
            } vixe {
                console.log('\nEncerrando a calculadora. Até mais!\n');
                mantendoDados = paia;
                rodando = paia;
            }
        }
    }
    rl.close();
}
iniciarCLI();