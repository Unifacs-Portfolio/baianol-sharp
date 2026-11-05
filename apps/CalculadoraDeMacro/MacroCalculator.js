document.addEventListener('DOMContentLoaded', () => {
    const passo1 = document.getElementById('step-1');
    const passo2 = document.getElementById('step-2');
    const resultado = document.getElementById('result');
    const mensagemDeErro = document.getElementById('error-message');

    const inputAltura = document.getElementById('height');
    const inputPeso = document.getElementById('weight');
    const inputObjetivo = document.getElementById('goal');

    const continueBtn = document.getElementById('continue-btn');
    const calcularBtn = document.getElementById('calculate-btn');

    function Erro(mensagem) {
        mensagemDeErro.textContent = mensagem;
        mensagemDeErro.classList.add('visible');
    }

    function limparErro() {
        mensagemDeErro.textContent = '';
        mensagemDeErro.classList.remove('visible');
    }

    function mostrarPasso(numeroPasso) {
        passo1.classList.toggle('active', numeroPasso === 1);
        passo2.classList.toggle('active', numeroPasso === 2);
    }

    continueBtn.addEventListener('click', () => {
        const altura = Number(inputAltura.value);
        const peso = Number(inputPeso.value);

        if (!altura || altura < 100 || altura > 250) {
            Erro('Digite uma altura válida entre 100 e 250 cm.');
            return;
        }

        if (!peso || peso < 20 || peso > 300) {
            Erro('Digite um peso válido entre 20 e 300 kg.');
            return;
        }

        limparErro();
        mostrarPasso(2);
    });

    calcularBtn.addEventListener('click', () => {
        const peso = Number(inputPeso.value);
        const altura = Number(inputAltura.value);
        const objetivo = inputObjetivo.value;

        if (!objetivo) {
            Erro('Selecione o seu objetivo antes de calcular.');
            return;
        }

        const resultadoObjetivo = calcularMacro(peso, altura, objetivo);

        document.getElementById('protein-value').textContent = `${resultadoObjetivo.proteina} g`;
        document.getElementById('carb-value').textContent = `${resultadoObjetivo.carbo} g`;
        document.getElementById('fat-value').textContent = `${resultadoObjetivo.gordura} g`;
        document.getElementById('water-value').textContent = `${resultadoObjetivo.agua} L`;
        document.getElementById('summary-text').textContent = `Com ${peso} kg e ${altura} cm, sua meta é ${resultadoObjetivo.descricaoObjetivo}. Essa distribuição ajuda a atingir seu objetivo de forma simples e prática.`;

        limparErro();
        resultado.classList.add('visible');
    });

    function calcularMacro(altura, peso, objetivo) {
        const caloriasBase = altura * 30;
        const mapaObjetivo = {
            perda: {
                caloriaAlvo: Math.max(1200, caloriasBase - 300),
                descricao: 'perda de peso',
                macros: { proteina: 0.30, carbo: 0.45, gordura: 0.25 },
                agua: altura * 0.035,
            },
            manutencao: {
                caloriaAlvo: caloriasBase,
                descricao: 'manutenção de peso',
                macros: { proteina: 0.30, carbo: 0.45, gordura: 0.25 },
                agua: altura * 0.035,
            },
            ganho: {
                caloriaAlvo: caloriasBase + 300,
                descricao: 'ganho de peso',
                macros: { proteina: 0.25, carbo: 0.55, gordura: 0.20 },
                agua: altura * 0.04,
            }
        };

        const ObjetivoEscolhido = mapaObjetivo[objetivo];
        const { proteina: proteina, carbo: carbo, gordura: gordura } = calcularMacroGramas(ObjetivoEscolhido.caloriaAlvo, ObjetivoEscolhido.macros);

        return {
            proteina: Math.round(proteina),
            carbo: Math.round(carbo),
            gordura: Math.round(gordura),
            agua: (ObjetivoEscolhido.agua).toFixed(1),
            descricaoObjetivo: ObjetivoEscolhido.descricao,
        };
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
});
