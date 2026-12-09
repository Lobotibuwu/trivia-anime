// Reglas de la partida en un solo lugar para facilitar futuros ajustes.
const PREGUNTAS_POR_PARTIDA = 10;
const TIEMPO_POR_TURNO = 20;
const TIEMPO_EXTRA = 10;
const PUNTOS_BASE = 100;
const PUNTOS_POR_SEGUNDO = 10;
const CANTIDAD_BOTS = 10;

// Guarda el avance de las preguntas, los turnos y el reloj de la partida.
let preguntaActual = 0;
let indiceJugador = 0;
let jugadores = [];
let jugadoresHumanos = [];
let tiempoRestante = TIEMPO_POR_TURNO;
let temporizador = null;
let preguntaResuelta = false;

// Banco de preguntas: cada una incluye respuestas aceptadas y el tema visual que usa.
const todasLasPreguntas = [
    { texto: "¿Cómo se llama el protagonista de Yu-Gi-Oh!?", respuestas: ["yugi", "yugi moto", "yugi mutou", "yugi muto"], tema: "tema-yugioh" },
    { texto: "¿Qué objeto antiguo contiene el espíritu de Atem?", respuestas: ["rompecabezas del milenio", "el rompecabezas del milenio", "puzzle del milenio"], tema: "tema-yugioh" },
    { texto: "¿Cómo se llama el protagonista de Jujutsu Kaisen?", respuestas: ["yuji itadori", "itadori", "yuji"], tema: "tema-jujutsu" },
    { texto: "¿Cuál es el apellido del maestro de cabello blanco que usa una venda en los ojos?", respuestas: ["gojo", "satoru gojo"], tema: "tema-jujutsu" },
    { texto: "¿Qué rey de las maldiciones vive dentro de Yuji?", respuestas: ["sukuna", "ryomen sukuna"], tema: "tema-jujutsu" },
    { texto: "¿Cómo se llama el protagonista de Demon Slayer?", respuestas: ["tanjiro", "tanjiro kamado"], tema: "tema-demonslayer" },
    { texto: "¿Cómo se llama la hermana de Tanjiro?", respuestas: ["nezuko", "nezuko kamado"], tema: "tema-demonslayer" },
    { texto: "¿Qué respiración usa Tanjiro al comienzo de su entrenamiento?", respuestas: ["respiracion del agua", "agua", "water breathing"], tema: "tema-demonslayer" },
    { texto: "¿Cómo se llama el protagonista de Attack on Titan?", respuestas: ["eren", "eren jaeger", "eren yeager"], tema: "tema-titan" },
    { texto: "¿Cuál es el apellido de Mikasa?", respuestas: ["ackerman", "mikasa ackerman"], tema: "tema-titan" },
    { texto: "¿Cómo se llama el cuerpo militar que explora fuera de las murallas?", respuestas: ["cuerpo de exploracion", "legion de reconocimiento", "tropa de exploracion"], tema: "tema-titan" },
    { texto: "¿Cuál es el nombre del protagonista de Tokyo Ghoul?", respuestas: ["ken kaneki", "kaneki", "ken"], tema: "tema-tokyoghoul" },
    { texto: "¿En qué tipo de ser se convierte Kaneki tras recibir un trasplante?", respuestas: ["ghoul", "medio ghoul", "hibrido"], tema: "tema-tokyoghoul" },
    { texto: "¿Cómo se llama la cafetería donde trabajan varios ghouls?", respuestas: ["anteiku"], tema: "tema-tokyoghoul" },
    { texto: "¿Cómo se llama el protagonista de One Piece?", respuestas: ["luffy", "monkey d luffy", "monkey d. luffy"], tema: "tema-onepiece" },
    { texto: "¿Qué quiere encontrar Luffy para convertirse en el Rey de los Piratas?", respuestas: ["one piece", "el one piece"], tema: "tema-onepiece" },
    { texto: "¿Cómo se llama el espadachín de los Sombrero de Paja?", respuestas: ["zoro", "roronoa zoro"], tema: "tema-onepiece" },
    { texto: "¿Cómo se llama el protagonista de Solo Leveling?", respuestas: ["sung jinwoo", "jinwoo", "sung jin-woo"], tema: "tema-sololeveling" },
    { texto: "¿Qué recibe Jinwoo para poder subir de nivel?", respuestas: ["el sistema", "sistema"], tema: "tema-sololeveling" },
    { texto: "¿Cómo se llama el poder que permite a Jinwoo comandar a sus soldados?", respuestas: ["extraccion de sombras", "sombras", "shadow extraction"], tema: "tema-sololeveling" }
];

// Contendrá las diez preguntas elegidas y mezcladas para esta partida.
let preguntas = [];

// Devuelve una copia de la lista en orden aleatorio con el algoritmo Fisher-Yates.
function mezclarPreguntas(lista) {
    const copia = [...lista];

    for (let i = copia.length - 1; i > 0; i--) {
        const indice = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[indice]] = [copia[indice], copia[i]];
    }

    return copia;
}

// Lee los nombres, crea los perfiles y agrega bots si solo juega una persona.
function comenzarMultijugador() {
    const nombres = [1, 2, 3, 4]
        .map(numero => document.getElementById(`nombre-jugador-${numero}`).value.trim())
        .filter(Boolean);

    if (nombres.length === 0) {
        document.getElementById("aviso-jugadores").textContent = "Escribe al menos un nombre para jugar.";
        return;
    }

    jugadoresHumanos = nombres.map(nombre => ({
        nombre,
        esBot: false,
        correctas: 0,
        incorrectas: 0,
        puntos: 0,
        doblePuntosActivo: false,
        poderesUsados: { pista: false, tiempo: false, salto: false, doble: false, robo: false }
    }));
    jugadores = [...jugadoresHumanos];

    // En modo solitario, los diez bots compiten por puntos en segundo plano.
    if (jugadoresHumanos.length === 1) {
        jugadores.push(...crearBots());
    }

    document.getElementById("aviso-jugadores").textContent = "";
    document.getElementById("configuracion").hidden = true;
    document.getElementById("trivia").hidden = false;
    document.querySelector(".contador").hidden = false;
    iniciarTrivia();
}

// Crea diez competidores con distinta precisión para que la carrera sea variada.
function crearBots() {
    return Array.from({ length: CANTIDAD_BOTS }, (_, indice) => ({
        nombre: `Bot ${indice + 1}`,
        esBot: true,
        precision: 0.45 + Math.random() * 0.4,
        correctas: 0,
        incorrectas: 0,
        puntos: 0,
        doblePuntosActivo: false,
        poderesUsados: { pista: false, tiempo: false, salto: false, doble: false, robo: false }
    }));
}

// Prepara diez preguntas aleatorias y reinicia el marcador de cada jugador.
function iniciarTrivia() {
    clearInterval(temporizador);
    preguntas = mezclarPreguntas(todasLasPreguntas).slice(0, PREGUNTAS_POR_PARTIDA);
    preguntaActual = 0;
    indiceJugador = 0;
    preguntaResuelta = false;
    jugadores.forEach(jugador => {
        jugador.correctas = 0;
        jugador.incorrectas = 0;
        jugador.puntos = 0;
        jugador.doblePuntosActivo = false;
        jugador.poderesUsados = { pista: false, tiempo: false, salto: false, doble: false, robo: false };
    });
    actualizarContador();
    mostrarPregunta();
}

// Comprueba la respuesta del jugador cuyo turno está activo.
function verificar_respuesta() {
    if (preguntaResuelta) return;

    const entrada = document.getElementById("respuesta");
    const respuesta = entrada.value.toLowerCase().trim();

    if (respuesta === "") {
        document.getElementById("texto-resultado").textContent = "Escribe una respuesta";
        return;
    }

    const esCorrecta = esRespuestaCorrecta(respuesta, preguntas[preguntaActual].respuestas);
    resolverPregunta(esCorrecta, esCorrecta ? "¡Correcto!" : "Incorrecto.");
}

// Detiene el turno, suma puntos al jugador y prepara el siguiente turno.
function resolverPregunta(esCorrecta, mensaje) {
    if (preguntaResuelta) return;

    const jugador = jugadoresHumanos[indiceJugador];
    preguntaResuelta = true;
    actualizarBotonesPoder();
    clearInterval(temporizador);

    if (esCorrecta) {
        jugador.correctas++;
        const multiplicador = jugador.doblePuntosActivo ? 2 : 1;
        const puntosGanados = (PUNTOS_BASE + tiempoRestante * PUNTOS_POR_SEGUNDO) * multiplicador;
        jugador.puntos += puntosGanados;
        mensaje += ` ${multiplicador === 2 ? "¡Doble puntos! " : ""}¡+${puntosGanados} puntos!`;
        jugador.doblePuntosActivo = false;
    } else {
        jugador.incorrectas++;
        const respuestaCorrecta = preguntas[preguntaActual].respuestas[0];
        const respuestaVisible = respuestaCorrecta[0].toUpperCase() + respuestaCorrecta.slice(1);
        mensaje += ` La respuesta correcta era: ${respuestaVisible}.`;
    }

    // Los bots contestan esta pregunta automáticamente mientras juega la persona.
    if (jugadoresHumanos.length === 1) simularRespuestasBots();

    document.getElementById("icono-resultado").textContent = esCorrecta ? "✓" : "✕";
    document.getElementById("icono-resultado").className = esCorrecta ? "icono-correcto" : "icono-incorrecto";
    document.getElementById("texto-resultado").textContent = mensaje;
    document.body.classList.add(esCorrecta ? "estado-correcto" : "estado-incorrecto");
    document.getElementById("respuesta").disabled = true;
    document.getElementById("boton-verificar").disabled = true;
    actualizarContador();

    if (esCorrecta) {
        setTimeout(avanzarTurno, 700);
    } else {
        // Espera a que la persona lea la respuesta y decida cuándo continuar.
        const botonContinuar = document.getElementById("boton-continuar");
        botonContinuar.textContent = obtenerTextoContinuar();
        botonContinuar.hidden = false;
    }
}

// El texto del botón describe qué parte de la partida viene a continuación.
function obtenerTextoContinuar() {
    if (indiceJugador < jugadoresHumanos.length - 1) return "Siguiente jugador";
    if (preguntaActual < preguntas.length - 1) return "Siguiente pregunta";
    return "Ver clasificación";
}

// Da el turno al siguiente jugador; al terminar la ronda pasa a otra pregunta.
function avanzarTurno() {
    document.getElementById("boton-continuar").hidden = true;

    if (indiceJugador < jugadoresHumanos.length - 1) {
        indiceJugador++;
    } else {
        indiceJugador = 0;
        preguntaActual++;
    }

    if (preguntaActual < preguntas.length) {
        mostrarPregunta();
    } else {
        mostrarResultados();
    }
}

// Simula aciertos y rapidez para que cada bot consiga puntos en cada pregunta.
function simularRespuestasBots() {
    jugadores.filter(jugador => jugador.esBot).forEach(bot => {
        if (Math.random() < bot.precision) {
            bot.correctas++;
            const segundosRestantes = 3 + Math.floor(Math.random() * (TIEMPO_POR_TURNO - 2));
            bot.puntos += PUNTOS_BASE + segundosRestantes * PUNTOS_POR_SEGUNDO;
        } else {
            bot.incorrectas++;
        }
    });
}

// Actualiza tema, pregunta y nombre del jugador que tiene el turno.
function mostrarPregunta() {
    const pregunta = preguntas[preguntaActual];
    preguntaResuelta = false;
    document.body.className = pregunta.tema;
    document.getElementById("numero-pregunta").textContent =
        `Pregunta ${preguntaActual + 1} de ${preguntas.length} — Turno de ${jugadoresHumanos[indiceJugador].nombre}`;
    document.getElementById("pregunta").textContent = pregunta.texto;
    document.getElementById("icono-resultado").textContent = "";
    document.getElementById("texto-resultado").textContent = "";
    document.getElementById("boton-continuar").hidden = true;
    document.getElementById("pista").textContent = "";
    document.getElementById("respuesta").value = "";
    document.getElementById("respuesta").disabled = false;
    document.getElementById("boton-verificar").disabled = false;
    document.getElementById("respuesta").focus();
    actualizarContador();
    actualizarBotonesPoder();
    iniciarTemporizador();
}

// Muestra en los contadores los datos del jugador que está respondiendo.
function actualizarContador() {
    const jugador = jugadoresHumanos[indiceJugador];
    document.getElementById("correctas").textContent = jugador.correctas;
    document.getElementById("incorrectas").textContent = jugador.incorrectas;
    document.getElementById("puntos").textContent = jugador.puntos;
}

// Inicia veinte segundos para cada turno y lo marca fallido si llega a cero.
function iniciarTemporizador() {
    clearInterval(temporizador);
    tiempoRestante = TIEMPO_POR_TURNO;
    actualizarTemporizador();

    temporizador = setInterval(() => {
        tiempoRestante--;
        actualizarTemporizador();

        if (tiempoRestante <= 0) {
            resolverPregunta(false, "¡Se acabó el tiempo!");
        }
    }, 1000);
}

// Actualiza el reloj y avisa visualmente cuando quedan pocos segundos.
function actualizarTemporizador() {
    document.getElementById("tiempo").textContent = tiempoRestante;
    document.getElementById("reloj").classList.toggle("poco-tiempo", tiempoRestante <= 5);
}

// Da la primera letra de una respuesta; cada jugador puede usar la pista una vez.
function usarPista() {
    const jugador = jugadoresHumanos[indiceJugador];
    if (jugador.poderesUsados.pista || preguntaResuelta) return;

    jugador.poderesUsados.pista = true;
    const respuesta = preguntas[preguntaActual].respuestas[0];
    document.getElementById("pista").textContent = `Pista: la respuesta empieza con “${respuesta[0].toUpperCase()}”.`;
    actualizarBotonesPoder();
}

// Añade diez segundos al turno; cada jugador puede usar este poder una vez.
function usarTiempoExtra() {
    const jugador = jugadoresHumanos[indiceJugador];
    if (jugador.poderesUsados.tiempo || preguntaResuelta) return;

    jugador.poderesUsados.tiempo = true;
    tiempoRestante += TIEMPO_EXTRA;
    actualizarTemporizador();
    actualizarBotonesPoder();
}

// Cuenta el salto como respuesta fallida y avanza el turno sin dar puntos.
function saltarPregunta() {
    const jugador = jugadoresHumanos[indiceJugador];
    if (jugador.poderesUsados.salto || preguntaResuelta) return;

    jugador.poderesUsados.salto = true;
    actualizarBotonesPoder();
    resolverPregunta(false, "Saltaste esta pregunta.");
}

// Activa una sola vez el doble de puntos para el próximo acierto del jugador.
function activarDoblePuntos() {
    const jugador = jugadoresHumanos[indiceJugador];
    if (jugador.poderesUsados.doble || preguntaResuelta) return;

    jugador.poderesUsados.doble = true;
    jugador.doblePuntosActivo = true;
    document.getElementById("pista").textContent = "¡Doble puntos activado! Se aplicará a tu próximo acierto.";
    actualizarBotonesPoder();
}

// Transfiere hasta 100 puntos del participante con más puntos al jugador actual.
function robarPuntos() {
    const jugador = jugadoresHumanos[indiceJugador];
    if (jugador.poderesUsados.robo || preguntaResuelta) return;

    const lider = jugadores
        .filter(otroJugador => otroJugador !== jugador)
        .sort((jugadorA, jugadorB) => jugadorB.puntos - jugadorA.puntos)[0];

    if (!lider || lider.puntos === 0) {
        document.getElementById("pista").textContent = "Todavía no hay puntos disponibles para robar.";
        return;
    }

    const puntosRobados = Math.min(100, lider.puntos);
    lider.puntos -= puntosRobados;
    jugador.puntos += puntosRobados;
    jugador.poderesUsados.robo = true;
    document.getElementById("pista").textContent = `¡Robaste ${puntosRobados} puntos a ${lider.nombre}!`;
    actualizarContador();
    actualizarBotonesPoder();
}

// Desactiva poderes ya usados o mientras el turno se encuentra resuelto.
function actualizarBotonesPoder() {
    const poderes = jugadoresHumanos[indiceJugador].poderesUsados;
    document.getElementById("poder-pista").disabled = poderes.pista || preguntaResuelta;
    document.getElementById("poder-tiempo").disabled = poderes.tiempo || preguntaResuelta;
    document.getElementById("poder-saltar").disabled = poderes.salto || preguntaResuelta;
    document.getElementById("poder-doble").disabled = poderes.doble || preguntaResuelta;
    document.getElementById("poder-robo").disabled = poderes.robo || preguntaResuelta;
}

// Ordena a los jugadores por puntos y genera la tabla final de posiciones.
function mostrarResultados() {
    document.getElementById("trivia").hidden = true;
    document.querySelector(".contador").hidden = true;
    clearInterval(temporizador);

    const ranking = [...jugadores].sort((jugadorA, jugadorB) => jugadorB.puntos - jugadorA.puntos);
    const tabla = document.querySelector("#tabla-clasificacion tbody");
    tabla.replaceChildren();

    // Crea una fila con posición, puntaje y porcentaje para cada participante.
    ranking.forEach((jugador, indice) => {
        const fila = document.createElement("tr");
        if (indice === 0) fila.classList.add("primer-lugar");

        const porcentaje = Math.round((jugador.correctas / preguntas.length) * 100);
        const posicion = ["🥇 1", "🥈 2", "🥉 3"][indice] || `${indice + 1}`;
        const datos = [
            posicion,
            jugador.nombre,
            jugador.puntos,
            `${jugador.correctas} de ${preguntas.length}`,
            `${porcentaje}%`
        ];

        datos.forEach(dato => {
            const celda = document.createElement("td");
            celda.textContent = dato;
            fila.appendChild(celda);
        });
        tabla.appendChild(fila);
    });

    const pantallaFinal = document.getElementById("pantalla-final");
    pantallaFinal.hidden = false;
    document.getElementById("resultado-final").textContent =
        `¡${ranking[0].nombre} quedó en primer lugar con ${ranking[0].puntos} puntos!`;
}

// Vuelve a mostrar el juego y comienza otra partida con los mismos participantes.
function reiniciarTrivia() {
    document.getElementById("trivia").hidden = false;
    document.querySelector(".contador").hidden = false;
    document.getElementById("pantalla-final").hidden = true;
    iniciarTrivia();
}

// Calcula cuántos cambios separan dos textos (distancia de Levenshtein).
// Se usa una sola fila de cálculo para reducir la memoria necesaria.
function calcularDiferencias(textoUno, textoDos) {
    let filaAnterior = Array.from({ length: textoDos.length + 1 }, (_, indice) => indice);

    for (let fila = 1; fila <= textoUno.length; fila++) {
        const filaActual = [fila];

        for (let columna = 1; columna <= textoDos.length; columna++) {
            const costo = textoUno[fila - 1] === textoDos[columna - 1] ? 0 : 1;
            filaActual[columna] = Math.min(
                filaAnterior[columna] + 1,
                filaActual[columna - 1] + 1,
                filaAnterior[columna - 1] + costo
            );
        }

        filaAnterior = filaActual;
    }

    return filaAnterior[textoDos.length];
}

// Pasa el texto a minúsculas, quita espacios externos y elimina tildes.
function normalizarTexto(texto) {
    return texto.toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// Acepta una respuesta válida aunque tenga hasta dos caracteres de diferencia.
function esRespuestaCorrecta(respuesta, respuestasValidas) {
    const respuestaLimpia = normalizarTexto(respuesta);
    return respuestasValidas.some(respuestaValida =>
        calcularDiferencias(respuestaLimpia, normalizarTexto(respuestaValida)) <= 2
    );
}
