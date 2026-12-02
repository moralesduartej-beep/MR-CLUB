const listaPagos = document.getElementById("cuerpoTablaPagos");
const mensaje = document.getElementById("mensaje");
const selectPrestamo = document.getElementById("selectPrestamo");
const inputValorAbono = document.getElementById("valorAbono");
const formAbono = document.getElementById("formAbono");
const btnAbonar = document.getElementById("btnAbonar");

function formatoPesos(valor) {
    return "$ " + Math.round(Number(valor) || 0).toLocaleString("es-CO");
}

function mostrarAlerta(texto, tipo = "danger") {
    mensaje.className = `alert alert-${tipo} mb-4`;
    mensaje.textContent = texto;
}

function calcularTotalConInteres(prestamo) {
    const P = Number(prestamo.valorPrestamo) || 0;
    const n = Number(prestamo.numeroCuotas) || 0;
    const i = (Number(prestamo.tasaInteres) || 0) / 100;

    if (P <= 0 || n <= 0) return 0;
    if (i === 0) return P;

    const cuota = (P * i) / (1 - Math.pow(1 + i, -n));
    return Math.round(cuota * n);
}

function crearCelda(texto, clase = "") {
    const celda = document.createElement("td");
    celda.className = clase;
    celda.textContent = texto;
    return celda;
}

async function cargarPagos() {
    try {
        const respuesta = await fetch("../Modelo/gestionarPagos.php");
        if (respuesta.status === 401) {
            window.location.href = "Login.html";
            return;
        }
        const resultado = await respuesta.json();
        if (!respuesta.ok || !resultado.success) {
            throw new Error(resultado.mensaje || "Error al consultar los pagos");
        }

        mostrarResumen(resultado.prestamos, resultado.pagos);
        llenarSelectorPrestamos(resultado.prestamos);
        mostrarPagos(resultado.pagos);
    } catch (error) {
        mostrarAlerta(error.message, "danger");
    }
}

function mostrarResumen(prestamos, pagos) {
    const totalDeuda = prestamos.reduce((suma, p) => suma + calcularTotalConInteres(p), 0);
    const totalAbonado = pagos.reduce((suma, p) => suma + Number(p.valorCuota), 0);
    const saldoPendiente = Math.max(totalDeuda - totalAbonado, 0);

    document.getElementById("totalPrestado").textContent = formatoPesos(totalDeuda);
    document.getElementById("totalAbonado").textContent = formatoPesos(totalAbonado);
    document.getElementById("saldoPendiente").textContent = formatoPesos(saldoPendiente);
}

function llenarSelectorPrestamos(prestamos) {
    selectPrestamo.replaceChildren();
    const activos = prestamos.filter((p) => p.estado === "Activo");

    if (activos.length === 0) {
        const opt = document.createElement("option");
        opt.value = "";
        opt.textContent = "No tienes préstamos activos por pagar";
        selectPrestamo.append(opt);
        selectPrestamo.disabled = true;
        inputValorAbono.disabled = true;
        btnAbonar.disabled = true;
        return;
    }

    selectPrestamo.disabled = false;
    inputValorAbono.disabled = false;
    btnAbonar.disabled = false;

    const optDefault = document.createElement("option");
    optDefault.value = "";
    optDefault.textContent = "Selecciona un préstamo...";
    selectPrestamo.append(optDefault);

    activos.forEach((p) => {
        const total = calcularTotalConInteres(p);
        const pagado = Number(p.totalPagado) || 0;
        const saldo = Math.max(total - pagado, 0);

        const opt = document.createElement("option");
        opt.value = p.idPrestamo;
        opt.dataset.saldo = saldo;
        opt.textContent = `Préstamo #${p.idPrestamo} — Saldo pendiente: ${formatoPesos(saldo)}`;
        selectPrestamo.append(opt);
    });
}

function mostrarPagos(pagos) {
    listaPagos.replaceChildren();

    if (pagos.length === 0) {
        const fila = document.createElement("tr");
        const celda = document.createElement("td");
        celda.colSpan = 4;
        celda.className = "text-center py-4 text-muted";
        celda.textContent = "Aún no tienes pagos registrados.";
        fila.append(celda);
        listaPagos.append(fila);
        return;
    }

    pagos.forEach((pago) => {
        const fila = document.createElement("tr");
        fila.append(
            crearCelda(`Pago #${pago.idPago}`, "fw-bold"),
            crearCelda(`Préstamo #${pago.idPrestamo}`),
            crearCelda(pago.fechaPago),
            crearCelda(formatoPesos(pago.valorCuota), "text-end fw-semibold text-success")
        );
        listaPagos.append(fila);
    });
}

formAbono.addEventListener("submit", async (e) => {
    e.preventDefault();
    mensaje.className = "d-none";

    const idPrestamo = Number(selectPrestamo.value);
    const valorAbono = Number(inputValorAbono.value);
    const opcionSeleccionada = selectPrestamo.options[selectPrestamo.selectedIndex];
    const saldoMax = Number(opcionSeleccionada?.dataset?.saldo || 0);

    if (!idPrestamo) {
        mostrarAlerta("Por favor selecciona un préstamo activo.", "warning");
        return;
    }
    if (valorAbono <= 0) {
        mostrarAlerta("Ingresa un monto válido para abonar.", "warning");
        return;
    }
    if (valorAbono > saldoMax) {
        mostrarAlerta(`El monto no puede superar el saldo pendiente (${formatoPesos(saldoMax)}).`, "warning");
        return;
    }

    btnAbonar.disabled = true;

    try {
        const respuesta = await fetch("../Modelo/gestionarPagos.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idPrestamo, valorAbono })
        });
        const resultado = await respuesta.json();

        if (!respuesta.ok || !resultado.success) {
            throw new Error(resultado.mensaje || "No se pudo registrar el abono");
        }

        formAbono.reset();
        mostrarAlerta(resultado.mensaje, "success");
        await cargarPagos();
    } catch (error) {
        mostrarAlerta(error.message, "danger");
    } finally {
        btnAbonar.disabled = false;
    }
});

cargarPagos();