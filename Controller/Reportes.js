const formReportes = document.getElementById("formReportes");
const selectTipo = document.getElementById("tipoConsulta");
const grupoDato = document.getElementById("grupoDato");
const labelDato = document.getElementById("labelDato");
const inputDato = document.getElementById("criterioBusqueda");
const grupoFechas = document.getElementById("grupoFechas");
const inputFechaInicio = document.getElementById("fechaInicio");
const inputFechaFin = document.getElementById("fechaFin");
const btnLimpiar = document.getElementById("btnLimpiar");
const btnGenerar = document.getElementById("btnGenerar");

const alertaReporte = document.getElementById("alertaReporte");
const contenedorResultados = document.getElementById("contenedorResultados");
const tituloResultado = document.getElementById("tituloResultado");
const contadorRegistros = document.getElementById("contadorRegistros");
const tablaHead = document.getElementById("tablaHead");
const tablaBody = document.getElementById("tablaBody");

// Configuración de qué inputs necesita cada una de las 14 consultas
const configConsultas = {
    7:  { tipo: "texto", label: "Número de Cédula del Asociado", placeholder: "Ej: 1056974520" },
    8:  { tipo: "texto", label: "Número de Cédula del Asociado", placeholder: "Ej: 1056974520" },
    11: { tipo: "texto", label: "Número de Cédula del Asociado", placeholder: "Ej: 1056974520" },
    12: { tipo: "texto", label: "Código (ID) del Préstamo", placeholder: "Ej: 7" },
    14: { tipo: "texto", label: "Nombre de la Actividad", placeholder: "Ej: Bazar, Bingo, Rifa..." },
    5:  { tipo: "fechas" }
};

selectTipo.addEventListener("change", () => {
    const opcion = Number(selectTipo.value);
    const conf = configConsultas[opcion];

    grupoDato.classList.add("d-none");
    grupoFechas.classList.add("d-none");
    inputDato.required = false;
    inputFechaInicio.required = false;
    inputFechaFin.required = false;
    inputDato.value = "";

    if (conf?.tipo === "texto") {
        grupoDato.classList.remove("d-none");
        labelDato.textContent = conf.label;
        inputDato.placeholder = conf.placeholder;
        inputDato.required = true;
    } else if (conf?.tipo === "fechas") {
        grupoFechas.classList.remove("d-none");
        inputFechaInicio.required = true;
        inputFechaFin.required = true;
    }
});

btnLimpiar.addEventListener("click", () => {
    grupoDato.classList.add("d-none");
    grupoFechas.classList.add("d-none");
    alertaReporte.className = "d-none";
    contenedorResultados.classList.add("d-none");
});

function mostrarAlerta(texto, tipo = "danger") {
    alertaReporte.className = `alert alert-${tipo} mb-4`;
    alertaReporte.textContent = texto;
}

formReportes.addEventListener("submit", async (e) => {
    e.preventDefault();
    alertaReporte.className = "d-none";

    const payload = {
        tipo: Number(selectTipo.value),
        dato: inputDato.value.trim(),
        fechaInicio: inputFechaInicio.value,
        fechaFin: inputFechaFin.value
    };

    if (!payload.tipo) {
        mostrarAlerta("Por favor selecciona una consulta de la lista.", "warning");
        return;
    }

    btnGenerar.disabled = true;
    btnGenerar.textContent = "Consultando...";

    try {
        const res = await fetch("../Modelo/reportes.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await res.json();

        if (!res.ok || !data.success) {
            throw new Error(data.mensaje || "Error al generar la consulta");
        }

        renderizarTabla(data.columnas, data.filas);
    } catch (err) {
        contenedorResultados.classList.add("d-none");
        mostrarAlerta(err.message, "danger");
    } finally {
        btnGenerar.disabled = false;
        btnGenerar.textContent = "Generar Consulta";
    }
});

function renderizarTabla(columnas, filas) {
    tablaHead.replaceChildren();
    tablaBody.replaceChildren();
    contenedorResultados.classList.remove("d-none");

    const textoOpcion = selectTipo.options[selectTipo.selectedIndex]?.text || "Resultados";
    tituloResultado.textContent = textoOpcion;
    contadorRegistros.textContent = `${filas.length} ${filas.length === 1 ? "registro" : "registros"}`;

    if (!filas || filas.length === 0) {
        const tr = document.createElement("tr");
        const td = document.createElement("td");
        td.className = "text-center py-4 text-muted";
        td.textContent = "No se encontraron registros para esta consulta.";
        tr.append(td);
        tablaBody.append(tr);
        return;
    }

    // Encabezados
    const trHead = document.createElement("tr");
    columnas.forEach((col) => {
        const th = document.createElement("th");
        th.textContent = col;
        trHead.append(th);
    });
    tablaHead.append(trHead);

    // Filas de datos
    filas.forEach((fila) => {
        const tr = document.createElement("tr");
        columnas.forEach((col) => {
            const td = document.createElement("td");
            let valor = fila[col];

            // Formatear automáticamente como pesos colombianos si la columna es de dinero
            if (valor !== null && /valor|total|pagado|recaudado/i.test(col) && !isNaN(valor)) {
                valor = "$ " + Math.round(Number(valor)).toLocaleString("es-CO");
                td.className = "fw-semibold text-success";
            }

            td.textContent = valor ?? "";
            tr.append(td);
        });
        tablaBody.append(tr);
    });
}