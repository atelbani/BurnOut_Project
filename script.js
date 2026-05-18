// Este archivo controla navegación, tests, minijuegos, comunidad, el temporizador, la respiración guiada y el chat.

// Guarda los mensajes de la comunidad recuperándolos del navegador.
let mensajesForo = JSON.parse(localStorage.getItem('forumPosts')) || {};

// Estado compartido por los minijuegos de p5.js.
let modoJuego = ""; 
let img;
let pieces = [];
let grid = 3;
let selectedPiece = null;
let sacoImpacto = 0;
let burbujas = [];
let particulas = [];
let puntosJuego = 0;
let puzzleCompletado = false;

// Instancia de p5.js utilizada exclusivamente para la gráfica del test.
let graficoP5;

// Preguntas usadas tanto en el test inicial como en el test de evolución.
const testQuestions = [
    { id: "q1", label: "Agotamiento" },
    { id: "q2", label: "Estrés" },
    { id: "q3", label: "Desconexión" },
    { id: "q4", label: "Irritabilidad" },
    { id: "q5", label: "Concentración" },
    { id: "q6", label: "Baja eficacia" }
];

// Metadatos visuales y textos de ayuda para cada minijuego.
const gameMeta = {
    lienzo: {
        titulo: "Dibujo libre",
        instrucciones: "Mantén pulsado y dibuja manchas suaves sobre el lienzo.",
        scoreLabel: "Trazo libre"
    },
    puzzle: {
        titulo: "Puzzle personalizado",
        instrucciones: "Sube una imagen y toca dos piezas para intercambiarlas.",
        scoreLabel: "0/9"
    },
    boxeo: {
        titulo: "Saco de boxeo",
        instrucciones: "Toca el saco para descargar tensión con impactos visuales.",
        scoreLabel: "0"
    },
    burbujas: {
        titulo: "Burbujas antiestrés",
        instrucciones: "Explota las burbujas y mira cómo se despeja el panel.",
        scoreLabel: "0/120"
    }
};

// Navegación SPA 
// Muestra una pantalla y oculta el resto para simular una app de una sola página.
function showScreen(screenId) {
    // Selecciono todas las pantallas con la clase .screen y las oculto.
    // Así me aseguro de que nunca haya dos pantallas visibles a la vez.
    document.querySelectorAll('.screen').forEach(screen => screen.classList.add('hidden'));

    // Después muestro solo la pantalla cuyo id recibo como parámetro.
    document.getElementById(screenId).classList.remove('hidden');

    if (screenId === 'screen-welcome') {
        // Cuando entro al menú principal, actualizo el saludo con el nombre del usuario.
        actualizarMensajeBienvenida();
    }
    
    // Control del botón de chat flotante
    const chatBtn = document.getElementById('floating-chat');
    if (chatBtn) {
        // Creo una lista de pantallas donde quiero que el chat flotante esté disponible.
        const pantallasConChat = ['screen-welcome', 'screen-comunidad', 'screen-pomodoro', 'screen-test-inicial'];

        // Si la pantalla actual está en esa lista, muestro el botón; si no, lo oculto.
        pantallasConChat.includes(screenId) ? chatBtn.classList.remove('hidden') : chatBtn.classList.add('hidden');
    }
    
    // Limpieza de juegos al salir de la sección
    if (screenId !== 'screen-games') {
        // Si salgo de los minijuegos, borro el modo activo para que p5.js deje de dibujarlo.
        modoJuego = "";

        // clear() es una función de p5.js; compruebo que exista antes de llamarla.
        if (typeof clear === 'function') clear();
    }
}

// Registro y login
// Guarda los datos del registro y envía al usuario al test inicial
document.getElementById('register-form')?.addEventListener('submit', function(e) {
    // Evito el comportamiento por defecto del formulario, que sería recargar la página.
    e.preventDefault();

    // Agrupo los datos del formulario en un solo objeto para poder guardarlos juntos.
    const usuario = {
        nombre: document.getElementById('reg-nombre').value,
        apellidos: document.getElementById('reg-apellidos').value,
        email: document.getElementById('reg-email').value,
        edad: document.getElementById('reg-edad').value,
        ciudad: document.getElementById('reg-ciudad').value,
        testInicial: null
    };

    // localStorage solo guarda texto, por eso convierto el objeto a JSON.
    localStorage.setItem('userData', JSON.stringify(usuario));

    // Muestro una confirmación simple para que el usuario sepa que se registró.
    alert("¡Registro completado, " + usuario.nombre + "!");

    // Después del registro, envío al usuario al test inicial.
    showScreen('screen-test-inicial'); 
});

// Guarda el test de bienvenida como referencia inicial
function finalizarTest() {
    // Recupero el usuario guardado previamente durante el registro.
    const usuario = JSON.parse(localStorage.getItem('userData')) || {};

    // Añado al usuario una propiedad testInicial con los valores de los sliders.
    usuario.testInicial = leerValoresTest('test');

    // Vuelvo a guardar el usuario, ahora ya con los datos del test.
    localStorage.setItem('userData', JSON.stringify(usuario));

    // Al terminar el test inicial, se abre el menú principal.
    showScreen('screen-welcome');
}

// Lee los valores de sliders usando un prefijo: "test" o "retest" dependiendo cuál sea
function leerValoresTest(prefix) {
    // Uso reduce porque quiero transformar el array testQuestions en un objeto de resultados.
    return testQuestions.reduce((valores, pregunta) => {
        // Construyo el id del input dinámicamente
        const input = document.getElementById(`${prefix}-${pregunta.id}`);

        // Si el input existe, guardo su valor numérico; si no existe, uso 50 como valor neutro.
        valores[pregunta.id] = input ? parseInt(input.value, 10) : 50;
        return valores;
    }, {});
}

// Personaliza el texto de bienvenida con el nombre guardado
function actualizarMensajeBienvenida() {
    // Recupero los datos del usuario para comprobar si hay nombre guardado.
    const usuario = JSON.parse(localStorage.getItem('userData')) || {};

    // Si existe nombre, lo añado detrás de "Bienvenido"; si no, dejo el texto genérico.
    const nombre = usuario.nombre ? `, ${usuario.nombre}` : "";
    const welcomeMessage = document.getElementById('welcome-message');

    // Compruebo que el elemento exista antes de modificar su texto.
    if (welcomeMessage) welcomeMessage.innerText = `Bienvenido${nombre}`;
}

// Función temporizador
let timer;
let timeLeft;
let isRunning = false;

// Actualiza el texto del reloj en formato mm:ss
function updateTimerDisplay() {
    // timeLeft está guardado en segundos, así que divido entre 60 para sacar los minutos.
    const minutes = Math.floor(timeLeft / 60);

    // El resto de dividir entre 60 son los segundos que quedan.
    const seconds = timeLeft % 60;

    // padStart añade un 0 delante cuando el número tiene un solo dígito.
    document.getElementById('timer-display').innerText = 
        `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// Inicia, pausa o reanuda el temporizador
function toggleTimer() {
    const btn = document.getElementById('btn-start');
    const inputMinutos = document.getElementById('timer-input');
    if (isRunning) {
        // Si el temporizador está activo, lo paro y permito cambiar los minutos.
        clearInterval(timer);
        btn.innerText = "Reanudar";
        inputMinutos.disabled = false;
    } else {
        // Si todavía no hay tiempo definido, lo calculo a partir del input.
        if (timeLeft === undefined || timeLeft === (inputMinutos.value * 60)) {
            timeLeft = inputMinutos.value * 60;
        }
        inputMinutos.disabled = true;
        btn.innerText = "Pausar";

        // setInterval ejecuta el bloque cada segundo para simular el reloj.
        timer = setInterval(() => {
            timeLeft--;
            updateTimerDisplay();
            if (timeLeft <= 0) {
                // Cuando llega a cero, detengo el intervalo y reinicio el estado.
                clearInterval(timer);
                alert("¡Tiempo cumplido!");
                resetTimer();
            }
        }, 1000);
    }
    isRunning = !isRunning;
}

// Reinicia el temporizador usando los minutos indicados por el usuario
function resetTimer() {
    // Limpio cualquier intervalo activo para evitar que corran varios relojes a la vez.
    clearInterval(timer);
    const inputMinutos = document.getElementById('timer-input');

    // Reinicio el tiempo usando el valor actual del campo de minutos.
    timeLeft = inputMinutos.value * 60;
    isRunning = false;
    inputMinutos.disabled = false;
    updateTimerDisplay();
    document.getElementById('btn-start').innerText = "Iniciar";
}

// Respiración guiada
let breathInterval;
let isBreathing = false;

// Activa o detiene la animación de respiración
function toggleBreathing() {
    const circle = document.getElementById('breathing-circle');
    const text = document.getElementById('breath-instructions');
    const btn = document.getElementById('btn-breath');

    if (!isBreathing) {
        // Marco la sesión como activa para que los textos sigan cambiando.
        isBreathing = true;

        // Esta clase activa la animación CSS del círculo.
        circle.classList.add('animate-breath');
        btn.innerText = "Detener";

        // Función interna para alternar instrucciones de respiración.
        const updateText = () => {
            text.innerText = "Inhala suavemente...";

            // A mitad del ciclo cambio el mensaje a exhalar.
            setTimeout(() => { if(isBreathing) text.innerText = "Exhala lentamente..."; }, 4000);
        };

        // Ejecuto una primera vez para que no haya que esperar al intervalo.
        updateText();

        // Cada 8 segundos se repite el ciclo completo de respiración.
        breathInterval = setInterval(updateText, 8000);
    } else {
        // Si ya estaba respirando, el mismo botón sirve para detener.
        stopBreathing();
    }
}

// Detiene la respiración guiada y devuelve los textos según el estado
function stopBreathing() {
    // Cambio el estado para que los setTimeout pendientes no sigan modificando el texto.
    isBreathing = false;

    // Quito la animación visual del círculo.
    document.getElementById('breathing-circle')?.classList.remove('animate-breath');

    // Detengo el intervalo del ciclo de respiración.
    clearInterval(breathInterval);
    if(document.getElementById('breath-instructions')) document.getElementById('breath-instructions').innerText = "Sesión terminada. Espero que te sientas reconfortado. Vuelve cuando lo necesites.";
    if(document.getElementById('btn-breath')) document.getElementById('btn-breath').innerText = "Reiniciar";
}

// Minijuegos
// Crea el canvas principal que comparten todos los minijuegos
function setup() {
    // p5.js ejecuta setup() una sola vez al cargar la página.
    // Aquí creo el canvas que después usarán todos los minijuegos.
    let canvas = createCanvas(320, 374);

    // Inserto ese canvas dentro del div #canvas-container definido en index.html.
    canvas.parent('canvas-container');

    // Dibujo un fondo inicial para que el canvas no aparezca vacío.
    dibujarFondoJuego();
    noStroke();
}

// Prepara el estado y la interfaz para el minijuego elegido
function iniciarJuego(tipo) {
    // Guardo el tipo de juego elegido. Esta variable decide qué dibuja draw().
    modoJuego = tipo;

    // Reinicio variables comunes para empezar cada juego desde cero.
    puntosJuego = 0;
    particulas = [];
    selectedPiece = null;
    puzzleCompletado = false;

    // Cambio la interfaz: oculto la selección y muestro el área de juego.
    document.getElementById('game-selection').classList.add('hidden');
    document.getElementById('game-area').classList.remove('hidden');

    // Cambio el título, las instrucciones y el marcador según el juego.
    actualizarCabeceraJuego(tipo);
    ocultarMensajePuzzle();
    dibujarFondoJuego();
    
    // Solo el puzzle necesita mostrar el input para subir una imagen.
    tipo === 'puzzle' ? document.getElementById('puzzle-upload').classList.remove('hidden') : document.getElementById('puzzle-upload').classList.add('hidden');

    if (tipo === 'burbujas') {
        // Si el juego elegido es burbujas, genero la cuadrícula de burbujas.
        crearBurbujas();
    }

    // Si es boxeo, el saco empieza sin oscilación.
    if (tipo === 'boxeo') sacoImpacto = 0;
}

// Función para salir del minijuego activo y volver a mostrar la selección
function volverAMenuJuegos() {
    // Limpio el estado general de minijuegos.
    modoJuego = ""; img = null;
    puntosJuego = 0;
    particulas = [];
    selectedPiece = null;
    puzzleCompletado = false;
    ocultarMensajePuzzle();

    // Vuelvo a mostrar las tarjetas de selección.
    document.getElementById('game-selection').classList.remove('hidden');
    document.getElementById('game-area').classList.add('hidden');

    // Limpio el canvas y redibujo el fondo.
    clear(); dibujarFondoJuego();
}

// Reinicia el minijuego que está activo en ese momento
function reiniciarJuegoActual() {
    // Si no hay juego activo, no hay nada que reiniciar.
    if (!modoJuego) return;

    // Guardo el juego actual antes de limpiar para poder iniciarlo otra vez.
    const juegoActual = modoJuego;
    if (juegoActual === "puzzle") {
        // En el puzzle además borro imagen, piezas y archivo seleccionado.
        img = null;
        pieces = [];
        puzzleCompletado = false;
        ocultarMensajePuzzle();
        const inputPuzzle = document.getElementById('file-input-puzzle');
        if (inputPuzzle) inputPuzzle.value = "";
    }

    // Vuelvo a iniciar el mismo juego desde cero.
    iniciarJuego(juegoActual);
}

// Actualiza el título, instrucciones y marcador del minijuego activo
function actualizarCabeceraJuego(tipo) {
    // Busco en gameMeta los textos correspondientes al juego recibido.
    const meta = gameMeta[tipo];

    // Si por error llega un tipo no válido, salgo de la función.
    if (!meta) return;

    // Actualizo los elementos visibles de la cabecera del minijuego.
    document.getElementById('game-title').innerText = meta.titulo;
    document.getElementById('game-instructions').innerText = meta.instrucciones;
    document.getElementById('game-score').innerText = meta.scoreLabel;
}

// Actualiza el marcador visible del minijuego
function actualizarMarcador(valor) {
    const marcador = document.getElementById('game-score');
    if (marcador) marcador.innerText = valor;
}

// Muestra el mensaje de éxito cuando el puzzle está resuelto
function mostrarMensajePuzzle() {
    const mensaje = document.getElementById('puzzle-success');
    if (mensaje) mensaje.classList.remove('hidden');
}

// Oculta el mensaje de éxito del puzzle
function ocultarMensajePuzzle() {
    const mensaje = document.getElementById('puzzle-success');
    if (mensaje) mensaje.classList.add('hidden');
}

// Dibuja el fondo suave dentro del canvas de minijuegos
function dibujarFondoJuego() {
    // background limpia el canvas con un color base claro.
    background(246, 250, 252);
    noStroke();

    // Los círculos translúcidos crean un fondo similar al de la interfaz general.
    fill(104, 211, 145, 28);
    circle(58, 62, 120);
    fill(251, 191, 36, 24);
    circle(width - 52, 76, 92);
    fill(44, 82, 130, 16);
    circle(width - 36, height - 42, 150);
}

// Bucle de p5.js que redibuja el minijuego activo
function draw() {
    // draw() se ejecuta continuamente en p5.js.
    // En juegos animados redibujo el fondo para que no queden rastros antiguos.
    if (modoJuego === "boxeo" || modoJuego === "burbujas" || modoJuego === "puzzle") dibujarFondoJuego();

    if (modoJuego === "lienzo" && mouseIsPressed) {
        // En el lienzo no limpio el fondo para que el dibujo permanezca.
        crearTrazoCalma(mouseX, mouseY);
        actualizarMarcador("Trazo");
    } else if (modoJuego === "puzzle" && img) {
        dibujarPuzzle();
    } else if (modoJuego === "boxeo") {
        dibujarSaco();
    } else if (modoJuego === "burbujas") {
        dibujarBurbujas();
    }

    // Las partículas se dibujan siempre al final para aparecer por encima.
    dibujarParticulas();
}

// Dibuja el trazo difuminado del lienzo de calma
function crearTrazoCalma(x, y) {
    // Evito dibujar si el ratón se sale del área del canvas.
    if (x < 0 || x > width || y < 0 || y > height) return;

    // Paleta de colores suaves usada para mantener una sensación relajante.
    const colores = [
        [104, 211, 145, 82],
        [56, 178, 172, 76],
        [246, 173, 85, 66],
        [99, 179, 237, 72]
    ];

    // Elijo un color aleatorio para que el lienzo tenga variedad.
    const c = random(colores);

    // Primer trazo: más ancho y transparente para crear un ligero efecto blur.
    stroke(c[0], c[1], c[2], 14);
    strokeWeight(random(7, 10));
    strokeCap(ROUND);
    line(pmouseX, pmouseY, x, y);

    // Segundo trazo: más definido, colocado encima del blur.
    stroke(c[0], c[1], c[2], c[3]);
    strokeWeight(random(4, 8));
    strokeCap(ROUND);
    line(pmouseX, pmouseY, x, y);

    // Pequeño círculo final para suavizar el final del trazo.
    noStroke();
    fill(c[0], c[1], c[2], 18);
    circle(x, y, random(7, 10));
}

// Crea partículas visuales para impactos, burbujas y celebraciones
function crearParticulas(x, y, colorBase, total = 10) {
    for (let i = 0; i < total; i++) {
        // Cada partícula tiene posición, velocidad, vida, tamaño y color.
        particulas.push({
            x,
            y,
            vx: random(-3.2, 3.2),
            vy: random(-3.6, 2.4),
            vida: random(22, 38),
            tam: random(3, 8),
            color: colorBase
        });
    }
}

// Dibuja y elimina partículas según su vida útil
function dibujarParticulas() {
    // Recorro de atrás hacia delante para poder borrar elementos sin alterar el bucle.
    for (let i = particulas.length - 1; i >= 0; i--) {
        const p = particulas[i];

        // Actualizo la posición según la velocidad de la partícula.
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.06;
        p.vida -= 1;

        // map convierte la vida restante en opacidad para que se desvanezcan.
        noStroke();
        fill(p.color[0], p.color[1], p.color[2], map(p.vida, 0, 38, 0, p.color[3]));
        circle(p.x, p.y, p.tam);

        // Cuando la vida llega a cero, elimino la partícula del array.
        if (p.vida <= 0) particulas.splice(i, 1);
    }
}

// Saco de boxeo
// Dibuja el saco de boxeo con oscilación e iluminación
function dibujarSaco() {
    push();
    translate(width / 2, 20);
    
    // Movimiento físico más fluido
    let oscilacion = sin(frameCount * 0.12) * sacoImpacto;
    rotate(oscilacion);
    
    // Cuerda metálica
    stroke(124, 134, 148);
    strokeWeight(3);
    line(0, 0, 0, 40);
    
    // Soporte del saco
    fill(71, 85, 105);
    noStroke();
    rectMode(CENTER);
    rect(0, 45, 40, 10, 2);
    
    // Cuerpo del saco (degradado simulado con capas)
    // Sombra base
    fill(120, 30, 32); 
    rect(0, 150, 95, 190, 30);
    
    // Color principal
    fill(210, 64, 64); 
    rect(0, 150, 85, 180, 25);
    
    // Brillo lateral para dar volumen
    fill(255, 255, 255, 40);
    rect(-20, 150, 10, 140, 10);

    fill(255, 235, 235, 80);
    ellipse(14, 112, 26, 12);
    
    // Detalles
    stroke(110, 26, 32);
    strokeWeight(1);
    line(-42, 100, 42, 100);
    line(-42, 200, 42, 200);
    noStroke();
    fill(255, 255, 255, 160);
    
    pop();
    
    // Fricción suave
    sacoImpacto *= 0.97;
}

// Genera la cuadrícula de burbujas para el minijuego antiestrés
function crearBurbujas() {
    burbujas = [];
    for(let i = 0; i < 10; i++) {
        for(let j = 0; j < 12; j++) {
            burbujas.push({
                x: 35 + i * 28,
                y: 34 + j * 27,
                petada: false,
                tam: random(20, 26),
                fase: random(TWO_PI)
            });
        }
    }
    actualizarMarcador(`0/${burbujas.length}`);
}

// Juego burbujas
// Dibuja burbujas activas, restos de burbujas explotadas y marcador
function dibujarBurbujas() {
    let petadas = 0;
    for (let b of burbujas) {
        if (!b.petada) {
            push();
            translate(b.x, b.y);
            
            // Efecto de flotación suave individual
            let offset = sin(frameCount * 0.05 + b.fase) * 2;
            
            // Cuerpo de la burbuja con color irisado
            noStroke();
            fill(200, 230, 255, 120); // Azul traslúcido
            circle(0, offset, b.tam);
            fill(180, 255, 218, 54);
            circle(3, offset + 3, b.tam * 0.7);
            
            // Borde brillante
            noFill();
            stroke(255, 255, 255, 180);
            strokeWeight(1.5);
            arc(0, offset, b.tam - 4, b.tam - 4, PI + QUARTER_PI, TWO_PI);
            
            // Reflejo de luz
            fill(255, 255, 255, 200);
            noStroke();
            ellipse(-5, offset - 5, 6, 4);
            pop();
        } else {
            // Burbuja petada: Efecto de confeti
            petadas++;
            noFill();
            stroke(200, 220, 230, 80);
            strokeWeight(1);
            circle(b.x, b.y, 22);
            // Pequeñas chispas del estallido
            for(let i=0; i<4; i++) {
                point(b.x + random(-10,10), b.y + random(-10,10));
            }
        }
    }
    actualizarMarcador(`${petadas}/${burbujas.length}`);
}

// Gestión del ratón en los minijuegos dentro del canvas
function mousePressed() {
    if (!estaDentroDelCanvas()) return;

    if (modoJuego === "boxeo") {
        // Detecta impacto cerca del saco y añade feedback visual.
        if (dist(mouseX, mouseY, width/2, 170) < 100) {
            sacoImpacto = 0.95;
            puntosJuego++;
            actualizarMarcador(puntosJuego);
            crearParticulas(mouseX, mouseY, [239, 68, 68, 180], 16);
        }
    }
    
    if (modoJuego === "burbujas") {
        for (let b of burbujas) {
            if (!b.petada && dist(mouseX, mouseY, b.x, b.y) < 16) {
                b.petada = true;
                crearParticulas(b.x, b.y, [14, 165, 233, 150], 8);
            }
        }
    }
    
    // Selecciona e intercambia dos piezas del puzzle
    if (modoJuego === "puzzle" && img) {
        let w = width/grid; let h = height/grid;
        let index = Math.floor(mouseX/w) + Math.floor(mouseY/h) * grid;
        if (index >= 0 && index < pieces.length) {
            if (selectedPiece === null) selectedPiece = index;
            else {
                [pieces[selectedPiece], pieces[index]] = [pieces[index], pieces[selectedPiece]];
                selectedPiece = null;
                comprobarPuzzleResuelto();
            }
        }
    }
}

// Evita que los clicks fuera del canvas afecten a los minijuegos
function estaDentroDelCanvas() {
    return mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
}

// Dibuja las piezas del puzzle y resalta la pieza seleccionada
function dibujarPuzzle() {
    let w = width / grid; let h = height / grid;
    for (let i = 0; i < pieces.length; i++) {
        image(pieces[i].img, (i % grid) * w, Math.floor(i / grid) * h, w, h);
        stroke(255, 255, 255, 140);
        strokeWeight(1);
        noFill();
        rect((i % grid) * w, Math.floor(i / grid) * h, w, h);
        if (selectedPiece === i) {
            stroke(246, 173, 85);
            strokeWeight(5);
            noFill();
            rect((i % grid) * w + 3, Math.floor(i / grid) * h + 3, w - 6, h - 6, 8);
        }
    }
}

// Cuenta cuántas piezas están en su posición correcta
function contarPiezasCorrectas() {
    return pieces.reduce((total, piece, index) => total + (piece.id === index ? 1 : 0), 0);
}

// Mezcla las piezas evitando que el puzzle empiece resuelto por azar
function mezclarPiezasPuzzle() {
    pieces.sort(() => Math.random() - 0.5);
    if (pieces.length > 1 && contarPiezasCorrectas() === pieces.length) {
        [pieces[0], pieces[1]] = [pieces[1], pieces[0]];
    }
}

// Comprueba si el puzzle está terminado y lanza el mensaje de enhorabuena
function comprobarPuzzleResuelto() {
    const correctas = contarPiezasCorrectas();
    actualizarMarcador(`${correctas}/${pieces.length}`);
    if (pieces.length > 0 && correctas === pieces.length && !puzzleCompletado) {
        puzzleCompletado = true;
        selectedPiece = null;
        actualizarMarcador("Listo");
        document.getElementById('game-instructions').innerText = "Respira: lo has completado con calma.";
        mostrarMensajePuzzle();
        crearParticulas(width / 2, height / 2, [104, 211, 145, 170], 34);
    }
}


// Carga la imagen elegida por el usuario y la divide en piezas de puzzle
document.getElementById('file-input-puzzle')?.addEventListener('change', (e) => {
    let file = e.target.files[0];
    if (file) {
        let url = URL.createObjectURL(file);
        loadImage(url, (loadedImg) => {
            img = loadedImg; img.resize(width, height);
            pieces = [];
            for (let i = 0; i < grid * grid; i++) {
                let x = (i % grid) * (img.width / grid);
                let y = Math.floor(i / grid) * (img.height / grid);
                pieces.push({ id: i, img: img.get(x, y, img.width/grid, img.height/grid) });
            }
            mezclarPiezasPuzzle();
            selectedPiece = null;
            puzzleCompletado = false;
            ocultarMensajePuzzle();
            actualizarMarcador(`${contarPiezasCorrectas()}/${pieces.length}`);
        });
    }
});

// Red de apoyo
// Abre una categoría del foro y muestra sus publicaciones
function abrirForo(nombreForo) {
    document.getElementById('comunidad-menu').classList.add('hidden');
    document.getElementById('foro-detalle').classList.remove('hidden');
    document.getElementById('foro-titulo').innerText = `Foro de ${nombreForo}`;
    document.getElementById('foro-detalle').dataset.categoria = nombreForo;
    cargarMensajes(nombreForo);
}

// Renderiza los mensajes guardados de una categoría
function cargarMensajes(categoria) {
    const contenedor = document.querySelector('.foro-vacio');
    const posts = mensajesForo[categoria] || [];
    contenedor.innerHTML = posts.length === 0 ? `<p>No hay mensajes todavía.</p>` : posts.map(p => `
        <div class="post-card">
            <div class="post-header"><strong>👤 ${p.autor}</strong></div>
            <p>${p.texto}</p>
        </div>
    `).join('');
}

// Publica un nuevo mensaje en la categoría abierta
function publicarMensaje() {
    // Capturo el textarea donde el usuario escribe el mensaje.
    const campo = document.getElementById('nuevo-post');

    // trim() elimina espacios al principio y al final para evitar mensajes vacíos con espacios.
    const texto = campo.value.trim();

    // La categoría activa se guardó en data-categoria al abrir el foro.
    const categoria = document.getElementById('foro-detalle').dataset.categoria;

    // Recupero el nombre del usuario para mostrar quién publica.
    const datosUser = JSON.parse(localStorage.getItem('userData'));

    // Si no hay texto real, no se publica nada.
    if (texto === "") return;

    // Creo un objeto sencillo para cada publicación.
    // Date.now() genera un id numérico único basado en el tiempo actual.
    const nuevoPost = { id: Date.now(), autor: datosUser ? datosUser.nombre : "Anónimo", texto: texto };

    // Si es la primera publicación de esta categoría, creo su array.
    if (!mensajesForo[categoria]) mensajesForo[categoria] = [];

    // Añado el mensaje nuevo al array correspondiente.
    mensajesForo[categoria].push(nuevoPost);

    // Guardo y vuelvo a pintar el foro.
    actualizarStorageyVista(categoria);

    // Limpio el textarea para facilitar escribir otro mensaje.
    campo.value = "";
}

// Guarda los mensajes en localStorage y refresca la vista del foro
function actualizarStorageyVista(categoria) {
    // Convierto mensajesForo a texto porque localStorage no guarda objetos directamente.
    localStorage.setItem('forumPosts', JSON.stringify(mensajesForo));

    // Actualizo la pantalla para que el usuario vea el cambio al momento.
    cargarMensajes(categoria);
}

// Cierra el detalle del foro y vuelve al menú de categorías
function cerrarForo() {
    document.getElementById('foro-detalle').classList.add('hidden');
    document.getElementById('comunidad-menu').classList.remove('hidden');
}

// Tests de autoconocimiento
// Prepara el retest: restaura sliders, feedback, botón y la gráfica comparativa
function prepararRetest() {
    const usuario = JSON.parse(localStorage.getItem('userData'));
    const feedback = document.getElementById('test-feedback');
    const botonGuardar = document.getElementById('btn-guardar-evolucion');
    const graficaContainer = document.getElementById('grafica-container');
    if (feedback) feedback.classList.add('hidden');
    if (botonGuardar) botonGuardar.classList.remove('hidden');
    if (graficoP5) {
        graficoP5.remove();
        graficoP5 = null;
    }
    if (graficaContainer) graficaContainer.innerHTML = "";

    if (usuario && usuario.testInicial) {
        testQuestions.forEach((pregunta) => {
            const valorInicial = usuario.testInicial[pregunta.id] ?? 50;
            const labelInicial = document.getElementById(`val-inicial-${pregunta.id}`);
            const inputRetest = document.getElementById(`retest-${pregunta.id}`);
            if (labelInicial) labelInicial.innerText = valorInicial;
            if (inputRetest) inputRetest.value = valorInicial;
        });
    }
}

// Compara valores iniciales y actuales, oculta el botón y genera la gráfica
function compararResultados() {
    // Recupero los datos del usuario para acceder a su test inicial.
    const usuario = JSON.parse(localStorage.getItem('userData'));
    const botonGuardar = document.getElementById('btn-guardar-evolucion');

    // Construyo el objeto inicial leyendo las mismas preguntas definidas en testQuestions.
    const inicial = testQuestions.reduce((valores, pregunta) => {
        valores[pregunta.id] = parseInt(usuario.testInicial[pregunta.id] ?? 50, 10);
        return valores;
    }, {});

    // Leo los valores actuales del formulario de retest.
    const actual = leerValoresTest('retest');
    const feedback = document.getElementById('test-feedback');

    // Muestro el mensaje de resultado y oculto el botón para que no se pulse varias veces.
    feedback.classList.remove('hidden');
    if (botonGuardar) botonGuardar.classList.add('hidden');

    // Pinto la gráfica comparando datos iniciales y actuales.
    generarGrafica(inicial, actual);

    // some() devuelve true si al menos una pregunta ha mejorado.
    // En este caso "mejorar" significa que el valor actual es más bajo que el inicial.
    const hayMejora = testQuestions.some((pregunta) => actual[pregunta.id] < inicial[pregunta.id]);
    feedback.innerHTML = hayMejora ? `<p style="color: #68d391"><strong>¡Mejora detectada!</strong></p>` : `<p>Tranquilo, a veces puede ser un camino largo, no desistas en encontrar la calma.</p>`;
}

// Dibuja una gráfica horizontal con p5.js para comparar cada pregunta
function generarGrafica(inicial, actual) {
    // Si ya había una gráfica dibujada, la elimino para no acumular varios canvas.
    if (graficoP5) graficoP5.remove();

    // Creo un sketch independiente de p5.js solo para la gráfica.
    const sketch = (p) => {
        // setup se ejecuta una vez: crea el canvas y lo coloca dentro del contenedor.
        p.setup = () => { p.createCanvas(320, 390).parent('grafica-container'); p.noLoop(); };
        p.draw = () => {
            // Fondo transparente para que se integre con la tarjeta CSS.
            p.background(255, 255, 255, 0);

            // Convierto las preguntas en grupos con nombre, valor inicial y valor actual.
            const grupos = testQuestions.map((pregunta) => ({
                nombre: pregunta.label,
                inicial: inicial[pregunta.id],
                actual: actual[pregunta.id]
            }));
            const colorInicial = "#c7d8d5";
            const colorActual = "#7bc6a4";
            const startY = 62;
            const rowHeight = 48;
            const barX = 110;
            const barMaxWidth = 150;

            // Dibujo la leyenda superior de la gráfica.
            p.textFont('Segoe UI');
            p.textSize(13);
            p.textAlign(p.LEFT, p.CENTER);
            p.noStroke();
            p.fill("#263c3f");
            p.text("Leyenda", 24, 22);

            p.fill(colorInicial);
            p.rect(92, 15, 14, 14, 4);
            p.fill("#5f7477");
            p.text("Inicial", 112, 22);

            p.fill(colorActual);
            p.rect(174, 15, 14, 14, 4);
            p.fill("#5f7477");
            p.text("Actual", 194, 22);

            // Recorro cada grupo para dibujar una fila por pregunta.
            grupos.forEach((grupo, grupoIndex) => {
                // Cada fila baja rowHeight píxeles respecto a la anterior.
                const y = startY + grupoIndex * rowHeight;

                // Texto de la categoría evaluada.
                p.noStroke();
                p.fill("#5f7477");
                p.textAlign(p.RIGHT, p.CENTER);
                p.textSize(12);
                p.text(grupo.nombre, barX - 12, y + 12);

                // Barras de fondo que representan el 100%.
                p.fill("#eef5f3");
                p.rect(barX, y, barMaxWidth, 12, 8);
                p.rect(barX, y + 18, barMaxWidth, 12, 8);

                // Barras reales: p.map convierte porcentaje en ancho de barra.
                p.fill(colorInicial);
                p.rect(barX, y, p.map(grupo.inicial, 0, 100, 0, barMaxWidth), 12, 8);
                p.fill(colorActual);
                p.rect(barX, y + 18, p.map(grupo.actual, 0, 100, 0, barMaxWidth), 12, 8);

                // Valores numéricos al lado de cada barra.
                p.fill("#263c3f");
                p.textAlign(p.LEFT, p.CENTER);
                p.textSize(11);
                p.text(`${grupo.inicial}%`, barX + barMaxWidth + 8, y + 6);
                p.text(`${grupo.actual}%`, barX + barMaxWidth + 8, y + 24);
            });

            p.fill("#7a8e91");
            p.textSize(10);
            p.textAlign(p.CENTER, p.TOP);
            p.text("Cada fila compara tu valor inicial (gris) con el valor actual (verde).", p.width / 2, 358);
        };
    };
    graficoP5 = new p5(sketch);
}

// Chat
// Respuestas predefinidas del chat. Cada clave coincide con el texto enviado por los botones del HTML.
const botResponses = {
    "Tengo mucho estrés": "Accede al apartado <em>Desconexión digital</em>. Haz una pausa de 2 minutos: baja los hombros, respira lento y elige una sola tarea pequeña para continuar.",
    "No puedo dormir": "Prueba una desconexión progresiva: apaga pantallas, baja la luz y repite 5 ciclos de respiración lenta antes de dormir. Prueba la respiración guiada en el apartado <em>Vuelta a la calma</em>.",
    "Me siento agotado": "Tu cuerpo está pidiendo recuperación. Prioriza una pausa real, deja el móvil y, si puedes, date un paseo liberador. Puedes calcular tu tiempo de desconexión desde el apartado <em>Desconexión digital</em>.",
    "No puedo concentrarme": "Reduce los estímulos. Prueba una respiración guiada a través de <em>Vuelta a la calma</em>.",
    "Me cuesta desconectar": "Crea un cierre simbólico: escribe lo pendiente para mañana y juega a un minijuego en el apartado <em>Minijuegos</em>.",
    "Siento ansiedad": "Vuelve al presente: nombra 5 cosas que ves, 4 que sientes, 3 que oyes, 2 que hueles y 1 que saboreas. Si quieres desahogarte, prueba a jugar en <em>Minijuegos</em>.",
    "Necesito motivación": "Elige el paso más pequeño posible y celébralo cuando lo termines. Prueba a calcular el tiempo de concentración a través de <em>Desconexión digital</em>.",
    "Necesito un profesional": "Si esto se mantiene o te supera, hablar con un profesional puede ayudarte. Pide cita con nuestros profesionales a través de psicologia@burnout.com."
};

// Simulamos una conversación en la que devolvemos la respuesta predefinida
function botReply(userMsg) {
    // Localizo la ventana del chat donde se insertan los mensajes.
    const chatWin = document.getElementById('chat-window');

    // Primero añado el mensaje del usuario, que en realidad viene de un botón predefinido.
    chatWin.innerHTML += `<div class="user-msg">${userMsg}</div>`;

    // Busco la respuesta usando el texto exacto del botón como clave del objeto botResponses.
    // Si no existe una coincidencia, se muestra una respuesta genérica de seguridad.
    const response = botResponses[userMsg] || "Prueba una pausa breve y vuelve a elegir cómo quieres cuidarte ahora mismo.";

    // Uso setTimeout para que la respuesta no aparezca instantáneamente y simule una conversación.
    setTimeout(() => { chatWin.innerHTML += `<div class="bot-msg">${response}</div>`; chatWin.scrollTop = chatWin.scrollHeight; }, 600);
}
