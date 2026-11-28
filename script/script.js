// Everwinter: estado da ficha, regras de rolagem e persistência local.

const CHAVE_ARMAZENAMENTO = 'everwinter-personagem-v5';
const CHAVE_ANTIGA = 'everwinter-character-v5';

const NOMES_ATRIBUTOS = {
    FIS: 'Físico',
    AGI: 'Agilidade',
    INT: 'Intelecto',
    PRE: 'Presença'
};

const PERICIAS = [
    ['Atletismo', 'FIS'],
    ['Acrobacia', 'AGI'],
    ['Furtividade', 'AGI'],
    ['Prestidigitação', 'AGI'],
    ['Arcanismo', 'INT'],
    ['História', 'INT'],
    ['Investigação', 'INT'],
    ['Medicina', 'INT'],
    ['Religião', 'INT'],
    ['Sobrevivência', 'INT'],
    ['Persuasão', 'PRE'],
    ['Intimidação', 'PRE'],
    ['Enganação', 'PRE'],
    ['Atuação', 'PRE'],
    ['Adestramento', 'PRE'],
    ['Intuição', 'PRE']
];

const PERICIAS_COMBATE = [
    ['Luta', 'FIS/AGI'],
    ['Pontaria', 'AGI'],
    ['Magia', 'INT/PRE']
];

const SALVAGUARDAS = [
    ['Física', 'FIS'],
    ['Reflexos', 'AGI'],
    ['Mental', 'INT'],
    ['Social', 'PRE']
];

const TABELA_XP = [
    0, 100, 250, 450, 700,
    1000, 1400, 1900, 2500, 3200
];

const DADOS = ['d4', 'd6', 'd8', 'd10', 'd12'];

let personagem = personagemPadrao();

// Define a estrutura padrão da ficha.
function personagemPadrao() {
    return {
        nome: '',
        classe: '',
        raca: '',
        xp: 0,

        atributos: {
            FIS: 0,
            AGI: 0,
            INT: 0,
            PRE: 0
        },

        pericias: {},

        salvaguardasTreinadas: {
            Física: false,
            Reflexos: false,
            Mental: false,
            Social: false
        },

        pvAtuais: 0,
        pvMaximos: 0,
        pmAtuais: 0,
        pmMaximos: 0,
        defesa: 0,
        reducaoDano: 0,
        reis: 0,

        equipamentos: '',
        inventario: '',

        magias: {
            0: '',
            1: '',
            2: '',
            3: '',
            4: '',
            5: ''
        },

        anotacoes: ''
    };
}

// Converte fichas antigas para os nomes atuais dos campos.
function migrarChavesAntigas(dados) {
    const mapa = {
        name: 'nome',
        class: 'classe',
        race: 'raca',
        currentHp: 'pvAtuais',
        maxHp: 'pvMaximos',
        currentMp: 'pmAtuais',
        maxMp: 'pmMaximos',
        defense: 'defesa',
        damageReduction: 'reducaoDano',
        money: 'reis',
        equipment: 'equipamentos',
        inventory: 'inventario',
        spells: 'magias',
        notes: 'anotacoes',
        skills: 'pericias',
        attributes: 'atributos',
        trainedSaves: 'salvaguardasTreinadas'
    };

    const migrados = { ...dados };

    Object.entries(mapa).forEach(([antiga, nova]) => {
        if (!(nova in migrados) && antiga in migrados) {
            migrados[nova] = migrados[antiga];
        }
    });

    return migrados;
}

// Normaliza fichas importadas e preenche campos ausentes.
function normalizarPersonagem(dados) {
    dados = migrarChavesAntigas(dados);
    const base = personagemPadrao();

    return {
        ...base,
        ...dados,

        atributos: {
            ...base.atributos,
            ...(dados.atributos || {})
        },

        pericias: {
            ...base.pericias,
            ...(dados.pericias || {})
        },

        salvaguardasTreinadas: {
            ...base.salvaguardasTreinadas,
            ...(dados.salvaguardasTreinadas || {})
        },

        magias: {
            ...base.magias,
            ...(dados.magias || {})
        }
    };
}

// Converte pontos em dados.
function dadoPorPontos(pontos) {
    const indice = Math.max(
        0,
        Math.min(4, Number(pontos) || 0)
    );

    return DADOS[indice];
}

function pontosAtributo(chave) {
    return Number(personagem.atributos[chave]) || 0;
}

function dadoAtributo(chave) {
    return dadoPorPontos(pontosAtributo(chave));
}

function pontosPericia(nome) {
    return Number(personagem.pericias[nome]) || 0;
}

function dadoPericia(nome) {
    return dadoPorPontos(pontosPericia(nome));
}

// Calcula o nível exclusivamente pelo XP.
function nivelPorXP(xp) {
    let nivel = 1;

    TABELA_XP.forEach((limite, indice) => {
        if (Number(xp) >= limite) {
            nivel = indice + 1;
        }
    });

    return Math.min(10, nivel);
}

// Cria os atributos com rolagem clicável e pontos centralizados.
function renderizarAtributos() {
    const raiz = document.querySelector('#atributos');

    raiz.innerHTML = '';

    Object.entries(NOMES_ATRIBUTOS).forEach(([chave, nome]) => {
        const cartao = document.createElement('div');

        cartao.className = 'cartaoAtributo';

        cartao.innerHTML = `
            <button
                class="botaoAtributo"
                data-rolar-atributo="${chave}"
                aria-label="Rolar ${nome}"
            >
                <span class="nomeAtributo">
                    ${nome} (${chave})
                </span>

                <span class="etiquetaDado">
                    ${dadoAtributo(chave)}
                </span>
            </button>

            <div class="pontosAtributo">
                <input
                    data-atributo="${chave}"
                    aria-label="Pontos de ${nome}"
                    type="number"
                    min="0"
                    max="4"
                    value="${pontosAtributo(chave)}"
                >
            </div>
        `;

        raiz.append(cartao);
    });
}

// Monta perícias comuns e de combate.
function renderizarPericias(lista, idRaiz) {
    const raiz = document.querySelector(idRaiz);

    raiz.innerHTML = '';

    lista.forEach(([nome, atributo]) => {
        const cartao = document.createElement('div');

        cartao.className = 'cartaoPericia';

        const botao = document.createElement('button');

        botao.className = 'botaoRolagem';
        botao.dataset.rolar = nome;
        botao.dataset.atributo = atributo;

        botao.innerHTML = `
            <span class="nomeRolagem">
                ${nome} <small>(${atributo})</small>
            </span>
            <strong>${dadoPericia(nome)}</strong>
        `;

        const etiqueta = document.createElement('label');

        etiqueta.className = 'pontosPericia';

        etiqueta.innerHTML = `
            <input
                data-pontos-pericia="${nome}"
                aria-label="Pontos em ${nome}"
                type="number"
                min="0"
                max="4"
                value="${pontosPericia(nome)}"
            >
        `;

        cartao.append(botao, etiqueta);
        raiz.append(cartao);
    });
}

// Monta salvaguardas com caixa de seleção centralizada.
function renderizarSalvaguardas() {
    const raiz = document.querySelector('#salvaguardas');

    raiz.innerHTML = '';

    SALVAGUARDAS.forEach(([nome, chave]) => {
        const cartao = document.createElement('div');

        cartao.className = 'cartaoSalvaguarda';

        const botao = document.createElement('button');

        botao.className = 'botaoRolagem botaoSalvaguarda';
        botao.dataset.rolarSalvaguarda = nome;
        botao.dataset.atributo = chave;

        const textoDado = personagem.salvaguardasTreinadas[nome]
            ? `${dadoAtributo(chave)} / ${dadoAtributo(chave)}`
            : dadoAtributo(chave);

        botao.innerHTML = `
            <span class="nomeRolagem">
                ${nome} <small>(${chave})</small>
            </span>
            <strong>${textoDado}</strong>
        `;

        const etiqueta = document.createElement('label');

        etiqueta.className = 'treinamento';

        const caixaSelecao = document.createElement('input');

        caixaSelecao.type = 'checkbox';
        caixaSelecao.dataset.salvaguardaTreinada = nome;
        caixaSelecao.checked = Boolean(personagem.salvaguardasTreinadas[nome]);

        etiqueta.append(caixaSelecao);

        cartao.append(botao, etiqueta);
        raiz.append(cartao);
    });
}

// Atualiza a interface.
function renderizar() {
    renderizarAtributos();

    renderizarPericias(PERICIAS, '#pericias');
    renderizarPericias(PERICIAS_COMBATE, '#periciasCombate');

    renderizarSalvaguardas();

    preencherCampos();
    preencherMagias();

    atualizarNivel();
}

// Preenche os campos da ficha.
function preencherCampos() {
    document.querySelectorAll('[data-campo]').forEach(elemento => {
        const chave = elemento.dataset.campo;

        if (chave in personagem) {
            elemento.value = personagem[chave] ?? '';
        }
    });
}

function preencherMagias() {
    document.querySelectorAll('[data-magia]').forEach(elemento => {
        elemento.value = personagem.magias[elemento.dataset.magia] ?? '';
    });
}

// Lê os campos antes de salvar ou exportar.
function lerCampos() {
    document.querySelectorAll('[data-campo]').forEach(elemento => {
        const chave = elemento.dataset.campo;

        if (elemento.type === 'number') {
            personagem[chave] = Number(elemento.value) || 0;
        } else {
            personagem[chave] = elemento.value;
        }
    });

    document.querySelectorAll('[data-magia]').forEach(elemento => {
        personagem.magias[elemento.dataset.magia] = elemento.value;
    });
}

// Atualiza o nível.
function atualizarNivel() {
    const campoNivel = document.querySelector('#exibicaoNivel');

    if (campoNivel) {
        campoNivel.value = nivelPorXP(personagem.xp);
    }
}

// Salva a ficha no navegador.
function salvarLocal() {
    lerCampos();

    personagem.xp = Math.max(
        0,
        Number(personagem.xp) || 0
    );

    atualizarNivel();

    localStorage.setItem(
        CHAVE_ARMAZENAMENTO,
        JSON.stringify(personagem)
    );
}

// Carrega a ficha armazenada.
function carregarLocal() {
    try {
        const salvo = localStorage.getItem(CHAVE_ARMAZENAMENTO)
            || localStorage.getItem(CHAVE_ANTIGA);

        if (salvo) {
            personagem = normalizarPersonagem(JSON.parse(salvo));
        }
    } catch (erro) {
        console.warn(
            'Não foi possível carregar a ficha local:',
            erro
        );
    }
}

// Rolagem de dados.
function rolarDado(dado) {
    const lados = Number(dado.slice(1));

    return Math.floor(Math.random() * lados) + 1;
}

// Interpreta dois dados: crítico, falha crítica ou resultado normal.
function resolverDoisDados(primeiro, segundo) {
    const falha =
        (primeiro === 1 && segundo === 1) ||
        (primeiro === 2 && segundo === 2);

    const critico =
        primeiro === segundo && primeiro >= 5;

    return {
        resultado: critico
            ? primeiro + segundo
            : Math.max(primeiro, segundo),

        estado: falha
            ? 'falha'
            : critico
                ? 'critico'
                : '',

        etiqueta: falha
            ? 'Falha crítica'
            : critico
                ? 'Crítico'
                : ''
    };
}

// Rola um atributo.
function rolarAtributo(chave) {
    const dado = dadoAtributo(chave);
    const resultado = rolarDado(dado);

    adicionarLog(
        `${NOMES_ATRIBUTOS[chave]} (${chave})`,
        resultado,
        `${dado}: ${resultado}`
    );

    return resultado;
}

// Perícias flexíveis usam o atributo com maior pontuação.
function rolarPericia(nome, atributo) {
    const chaves = atributo.split('/');

    const chave = chaves.reduce(
        (melhor, atual) =>
            pontosAtributo(atual) > pontosAtributo(melhor)
                ? atual
                : melhor,
        chaves[0]
    );

    const dadoDoAtributo = dadoAtributo(chave);
    const dadoDaPericia = dadoPericia(nome);

    const resultadoAtributo = rolarDado(dadoDoAtributo);
    const resultadoPericia = rolarDado(dadoDaPericia);

    const desfecho = resolverDoisDados(
        resultadoAtributo,
        resultadoPericia
    );

    const detalhe = `
        ${chave} ${dadoDoAtributo}: ${resultadoAtributo}
        | Perícia ${dadoDaPericia}: ${resultadoPericia}
        ${desfecho.etiqueta ? `— ${desfecho.etiqueta}` : ''}
    `.trim();

    adicionarLog(
        nome,
        desfecho.resultado,
        detalhe,
        desfecho.estado
    );

    return desfecho.resultado;
}

// Salvaguarda não treinada usa um dado.
// Salvaguarda treinada usa dois dados e a regra combinada.
function rolarSalvaguarda(nome, chave) {
    const dado = dadoAtributo(chave);
    const primeiro = rolarDado(dado);

    if (!personagem.salvaguardasTreinadas[nome]) {
        adicionarLog(
            nome,
            primeiro,
            `${chave} ${dado}: ${primeiro}`
        );

        return primeiro;
    }

    const segundo = rolarDado(dado);

    const desfecho = resolverDoisDados(primeiro, segundo);

    const detalhe = `
        ${chave} ${dado}: ${primeiro}
        | ${chave} ${dado}: ${segundo}
        ${desfecho.etiqueta ? `— ${desfecho.etiqueta}` : ''}
    `.trim();

    adicionarLog(
        nome,
        desfecho.resultado,
        detalhe,
        desfecho.estado
    );

    return desfecho.resultado;
}

// Registra resultados no histórico.
function adicionarLog(nome, resultado, detalhe = '', estado = '') {
    const registro = document.querySelector('#entradasRegistro');

    const entrada = document.createElement('div');

    entrada.className = `entradaRegistro ${estado}`;

    const titulo = document.createElement('div');

    titulo.append(
        document.createTextNode(`${nome}: `)
    );

    const valor = document.createElement('strong');

    valor.textContent = String(resultado);

    titulo.append(valor);

    const descricao = document.createElement('small');

    descricao.textContent = detalhe;

    entrada.append(titulo, descricao);

    registro.prepend(entrada);
}

// Exporta a ficha em JSON.
function exportarJSON() {
    lerCampos();

    personagem.xp = Math.max(
        0,
        Number(personagem.xp) || 0
    );

    const arquivoBlob = new Blob(
        [JSON.stringify(personagem, null, 4)],
        { type: 'application/json' }
    );

    const endereco = URL.createObjectURL(arquivoBlob);

    const elementoLink = document.createElement('a');

    elementoLink.href = endereco;

    elementoLink.download = `everwinter-${(
        personagem.nome || 'personagem'
    ).toLowerCase().replace(/[^a-z0-9-]+/g, '-')}.json`;

    elementoLink.click();

    URL.revokeObjectURL(endereco);
}

// Importa uma ficha JSON.
function importarJSON(arquivo) {
    if (!arquivo) {
        return;
    }

    const leitor = new FileReader();

    leitor.onload = () => {
        try {
            personagem = normalizarPersonagem(
                JSON.parse(leitor.result)
            );

            renderizar();
            salvarLocal();

            alert('Ficha importada e salva localmente.');
        } catch (erro) {
            alert('Arquivo JSON inválido ou incompatível.');

            console.error(erro);
        }
    };

    leitor.readAsText(arquivo);
}

// Delegação de eventos para os botões de rolagem.
document.addEventListener('click', evento => {
    const botaoAtributo = evento.target.closest(
        '[data-rolar-atributo]'
    );

    if (botaoAtributo) {
        rolarAtributo(
            botaoAtributo.dataset.rolarAtributo
        );

        return;
    }

    const botaoSalvaguarda = evento.target.closest('[data-rolar-salvaguarda]');

    if (botaoSalvaguarda) {
        rolarSalvaguarda(
            botaoSalvaguarda.dataset.rolarSalvaguarda,
            botaoSalvaguarda.dataset.atributo
        );

        return;
    }

    const botaoPericia = evento.target.closest('[data-rolar]');

    if (botaoPericia) {
        rolarPericia(
            botaoPericia.dataset.rolar,
            botaoPericia.dataset.atributo
        );
    }
});

// Caixa de seleção de treinamento atualiza apenas o dado exibido.
document.addEventListener('change', evento => {
    const caixaSelecao = evento.target.closest('[data-salvaguarda-treinada]');

    if (!caixaSelecao) {
        return;
    }

    personagem.salvaguardasTreinadas[
        caixaSelecao.dataset.salvaguardaTreinada
    ] = caixaSelecao.checked;

    salvarLocal();

    const cartao = caixaSelecao.closest('.cartaoSalvaguarda');

    const botao = cartao.querySelector('[data-rolar-salvaguarda]');

    const nome = botao.dataset.rolarSalvaguarda;
    const chave = botao.dataset.atributo;

    botao.querySelector('strong').textContent =
        personagem.salvaguardasTreinadas[nome]
            ? `${dadoAtributo(chave)} / ${dadoAtributo(chave)}`
            : dadoAtributo(chave);
});

// Campos de pontos e texto salvam automaticamente.
document.addEventListener('input', evento => {
    if (evento.target.matches('[data-atributo]')) {
        const chave = evento.target.dataset.atributo;

        personagem.atributos[chave] = Math.max(
            0,
            Math.min(4, Number(evento.target.value) || 0)
        );

        // Atualiza o dado do atributo sem recriar o campo.
        const cartao = evento.target.closest('.cartaoAtributo');

        cartao.querySelector('.etiquetaDado').textContent =
            dadoAtributo(chave);

        // Atualiza os dados exibidos nas salvaguardas.
        atualizarDadosSalvaguardas();

        salvarLocal();

    } else if (evento.target.matches('[data-pontos-pericia]')) {
        const nome = evento.target.dataset.pontosPericia;

        personagem.pericias[nome] = Math.max(
            0,
            Math.min(4, Number(evento.target.value) || 0)
        );

        // Atualiza o dado exibido sem recriar os campos.
        atualizarDadoPericia(nome);

        salvarLocal();

    } else if (evento.target.matches('[data-campo]')) {
        personagem[evento.target.dataset.campo] = evento.target.value;

        if (evento.target.dataset.campo === 'xp') {
            atualizarNivel();
        }

        salvarLocal();

    } else if (evento.target.matches('[data-magia]')) {
        personagem.magias[
            evento.target.dataset.magia
        ] = evento.target.value;

        salvarLocal();
    }
});

// Atualiza os dados exibidos nas salvaguardas.
function atualizarDadosSalvaguardas() {
    document.querySelectorAll('[data-rolar-salvaguarda]').forEach(botao => {
        const nome = botao.dataset.rolarSalvaguarda;
        const chave = botao.dataset.atributo;

        botao.querySelector('strong').textContent =
            personagem.salvaguardasTreinadas[nome]
                ? `${dadoAtributo(chave)} / ${dadoAtributo(chave)}`
                : dadoAtributo(chave);
    });
}

// Atualiza o dado de uma perícia específica.
function atualizarDadoPericia(nome) {
    document.querySelectorAll('[data-rolar]').forEach(botao => {
        if (botao.dataset.rolar !== nome) {
            return;
        }

        botao.querySelector('strong').textContent = dadoPericia(nome);
    });
}

// Exportação.
document.querySelector('#botaoExportar').addEventListener(
    'click',
    exportarJSON
);

// Importação.
document.querySelector('#arquivoImportar').addEventListener(
    'change',
    evento => {
        importarJSON(evento.target.files[0]);

        evento.target.value = '';
    }
);

// Limpa o histórico de rolagens.
document.querySelector('#botaoLimparRegistro').addEventListener(
    'click',
    () => {
        document.querySelector('#entradasRegistro').replaceChildren();
    }
);

// Cria uma nova ficha.
document.querySelector('#botaoNovo').addEventListener(
    'click',
    () => {
        if (
            !confirm(
                'Criar uma ficha nova? Isso substituirá a ficha salva neste navegador.'
            )
        ) {
            return;
        }

        personagem = personagemPadrao();

        renderizar();
        salvarLocal();
    }
);

// Inicialização.
carregarLocal();
renderizar();
