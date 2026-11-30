const formPrestamo = document.getElementById("formPrestamo");
const selectAsociado = document.getElementById("selectAsociado");
const inputMonto = document.getElementById("montoPrestamo");
const inputPlazo = document.getElementById("plazoMeses");
const inputTasa = document.getElementById("tasaInteres");
const spanCuotaEstimada = document.getElementById("cuotaEstimada");
const spanTotalEstimado = document.getElementById("totalEstimado");
const listaSolicitudes = document.getElementById("listaSolicitudes");
const listaPrestamos = document.getElementById("listaPrestamos");

function formatoPesos(valor) {
    return "$ " + Math.round(Number(valor) || 0).toLocaleString("es-CO");
}

// Calcula cuota mensual fija y total a pagar (sistema francés)
function calcularAmortizacion(monto, plazo, tasaPorcentaje) {
    const P = Number(monto) || 0;
    const n = Number(plazo) || 0;
    const i = (Number(tasaPorcentaje) || 0) / 100;

    if (P <= 0 || n <= 0) {
        return { cuota: 0, total: 0 };
    }
    if (i === 0) {
        return { cuota: P / n, total: P };
    }

    const cuota = (P * i) / (1 - Math.pow(1 + i, -n));
    const total = cuota * n;
    return { cuota, total };
}

function actualizarResumenCalculo() {
    const tasa = String(inputTasa.value).replace(",", ".");
    const { cuota, total } = calcularAmortizacion(inputMonto.value, inputPlazo.value, tasa);
    spanCuotaEstimada.textContent = formatoPesos(cuota);
    spanTotalEstimado.textContent = formatoPesos(total);
}

inputMonto.addEventListener("input", actualizarResumenCalculo);
inputPlazo.addEventListener("input", actualizarResumenCalculo);
inputTasa.addEventListener("input", actualizarResumenCalculo);

async function solicitarApi(url, metodo = "GET", datos) {
    const opciones = {
        method: metodo,
        headers: { "Content-Type": "application/json" },
    };
    if (datos) {
        opciones.body = JSON.stringify(datos);
    }
    const respuesta = await fetch(url, opciones);
    if (respuesta.status === 401) {
        window.location.href = "Login.html";
        throw new Error("Sesión no iniciada");
    }
    const resultado = await respuesta.json();
    if (!respuesta.ok || !resultado.success) {
        throw new Error(resultado.mensaje || "Error en la solicitud");
    }
    return resultado;
}

// ===== Cargar asociados activos en el desplegable =====
async function cargarAsociados() {
    try {
        const resultado = await solicitarApi("../Modelo/listarAsociados.php");
        selectAsociado.innerHTML = '<option value="">Seleccione un asociado...</option>';

        (resultado.asociados || [])
            .filter((asociado) => (asociado.estado || "Activo") === "Activo")
            .forEach((asociado) => {
                const opcion = document.createElement("option");
                opcion.value = asociado.idAsociado;
                opcion.textContent = `${asociado.nombres} ${asociado.apellidos} - ${asociado.documento}`;
                selectAsociado.append(opcion);
            });
    } catch (error) {
        alert("Error al cargar los asociados: " + error.message);
    }
}

function crearCelda(texto, clase = "") {
    const celda = document.createElement("td");
    celda.className = clase;
    celda.textContent = texto;
    return celda;
}

// ===== Tabla 1: Solicitudes Pendientes =====
function mostrarSolicitudes(solicitudes) {
    listaSolicitudes.replaceChildren();

    if (!solicitudes || solicitudes.length === 0) {
        const fila = document.createElement("tr");
        const celda = document.createElement("td");
        celda.colSpan = 7;
        celda.className = "sin-datos";
        celda.textContent = "No hay solicitudes pendientes.";
        fila.append(celda);
        listaSolicitudes.append(fila);
        return;
    }

    solicitudes.forEach((sol) => {
        const { cuota } = calcularAmortizacion(sol.valorPrestamo, sol.numeroCuotas, sol.tasaInteres);
        const fila = document.createElement("tr");

        const tdAcciones = document.createElement("td");
        const btnAprobar = document.createElement("button");
        btnAprobar.type = "button";
        btnAprobar.className = "btn-accion btn-aprobar";
        btnAprobar.innerHTML = '<i class="fa-solid fa-check"></i> Aprobar';
        btnAprobar.addEventListener("click", () => gestionarSolicitud(sol.idPrestamo, "Activo"));

        const btnRechazar = document.createElement("button");
        btnRechazar.type = "button";
        btnRechazar.className = "btn-accion btn-rechazar";
        btnRechazar.innerHTML = '<i class="fa-solid fa-xmark"></i> Rechazar';
        btnRechazar.addEventListener("click", () => gestionarSolicitud(sol.idPrestamo, "Rechazado"));

        tdAcciones.append(btnAprobar, btnRechazar);

        fila.append(
            crearCelda(sol.fechaPrestamo || ""),
            crearCelda(`${sol.nombres} ${sol.apellidos}`),
            crearCelda(formatoPesos(sol.valorPrestamo)),
            crearCelda(`${sol.numeroCuotas} meses`),
            crearCelda(`${sol.tasaInteres}%`),
            crearCelda(formatoPesos(cuota)),
            tdAcciones
        );
        listaSolicitudes.append(fila);
    });
}

async function gestionarSolicitud(idPrestamo, nuevoEstado) {
    const texto = nuevoEstado === "Activo" ? "aprobar" : "rechazar";
    if (!confirm(`¿Seguro que deseas ${texto} esta solicitud?`)) return;

    try {
        const resultado = await solicitarApi("../Modelo/gestionarPrestamos.php", "PUT", {
            idPrestamo,
            estado: nuevoEstado
        });
        alert(resultado.mensaje);
        await cargarPrestamos();
    } catch (error) {
        alert(error.message);
    }
}

// ===== Tabla 2: Seguimiento de Préstamos =====
function crearBadgeEstado(pagado) {
    const celda = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = pagado ? "badge badge-pagado" : "badge badge-activo";
    badge.textContent = pagado ? "Pagado" : "Activo";
    celda.append(badge);
    return celda;
}

function mostrarPrestamos(prestamos) {
    listaPrestamos.replaceChildren();

    if (!prestamos || prestamos.length === 0) {
        const fila = document.createElement("tr");
        const celda = document.createElement("td");
        celda.colSpan = 7;
        celda.className = "sin-datos";
        celda.textContent = "No hay préstamos registrados.";
        fila.append(celda);
        listaPrestamos.append(fila);
        return;
    }

    prestamos.forEach((prestamo) => {
        const { cuota, total } = calcularAmortizacion(
            prestamo.valorPrestamo,
            prestamo.numeroCuotas,
            prestamo.tasaInteres
        );
        const saldo = Math.max(Math.round(total) - Number(prestamo.totalPagado), 0);
        const pagado = saldo === 0 || prestamo.estado === "Pagado";

        const fila = document.createElement("tr");
        fila.append(
            crearCelda(prestamo.idPrestamo),
            crearCelda(`${prestamo.nombres} ${prestamo.apellidos}`),
            crearCelda(formatoPesos(prestamo.valorPrestamo)),
            crearCelda(formatoPesos(cuota)),
            crearCelda(formatoPesos(saldo)),
            crearCelda(`${prestamo.cuotasPagadas}/${prestamo.numeroCuotas}`),
            crearBadgeEstado(pagado)
        );
        listaPrestamos.append(fila);
    });
}

async function cargarPrestamos() {
    try {
        const resultado = await solicitarApi("../Modelo/gestionarPrestamos.php");
        mostrarSolicitudes(resultado.solicitudes || []);
        mostrarPrestamos(resultado.prestamos || []);
    } catch (error) {
        alert("Error al cargar los préstamos: " + error.message);
    }
}

// ===== Registrar préstamo directamente =====
formPrestamo.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const datos = {
        idAsociado: Number(selectAsociado.value),
        valorPrestamo: Number(inputMonto.value),
        numeroCuotas: Number(inputPlazo.value),
        tasaInteres: Number(String(inputTasa.value).replace(",", ".")),
    };

    if (!datos.idAsociado) {
        alert("Selecciona un asociado");
        return;
    }
    if (!(datos.valorPrestamo > 0)) {
        alert("Ingresa un monto válido");
        return;
    }
    if (!Number.isInteger(datos.numeroCuotas) || datos.numeroCuotas < 1) {
        alert("Ingresa un plazo válido en meses");
        return;
    }
    if (!(datos.tasaInteres >= 0)) {
        alert("Ingresa una tasa de interés válida");
        return;
    }

    const boton = formPrestamo.querySelector("button[type='submit']");
    boton.disabled = true;

    try {
        const resultado = await solicitarApi("../Modelo/gestionarPrestamos.php", "POST", datos);
        formPrestamo.reset();
        inputTasa.value = "1.5";
        actualizarResumenCalculo();
        await cargarPrestamos();
        alert(resultado.mensaje);
    } catch (error) {
        alert(error.message);
    } finally {
        boton.disabled = false;
    }
});

cargarAsociados();
cargarPrestamos();