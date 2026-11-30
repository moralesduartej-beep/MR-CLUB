const listaActividades = document.getElementById("listaActividades");
const formActividad = document.getElementById("formActividad");
const elementoModal = document.getElementById("modalActividad");
const modalActividad = new bootstrap.Modal(elementoModal);

const buscadorActividad = document.getElementById("buscadorActividad");
const filtroEstado = document.getElementById("filtroEstado");

let Administrador = false;
let Actividades = [];
let accionesConfiguradas = false;

async function solicitarApi(metodo, datos = null) {
  const opciones = {
    method: metodo,
    headers: { "Content-Type": "application/json" },
  };

  if (datos) {
    opciones.body = JSON.stringify(datos);
  }

  const respuesta = await fetch("../Modelo/gestionarActividades.php", opciones);
  const resultado = await respuesta.json();

  if (respuesta.status === 401) {
    window.location.href = "login.html";
    return;
  }
  if (!respuesta.ok || !resultado.success) {
    throw new Error(resultado.mensaje || "Error en la solicitud");
  }
  return resultado;
}

function obtenerEstadoActividad(fechaEvento) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const fecha = new Date(fechaEvento + "T00:00:00");
  return fecha >= hoy ? "Próxima" : "Finalizada";
}

function actualizarKPIs() {
  let proximas = 0;
  let totalRecaudado = 0;
  let totalInscritos = 0;

  Actividades.forEach((act) => {
    if (obtenerEstadoActividad(act.fechaEvento) === "Próxima") {
      proximas++;
    }
    if (act.totalRecaudado !== null && act.totalRecaudado !== "") {
      totalRecaudado += Number(act.totalRecaudado) || 0;
    }
    totalInscritos += Number(act.inscritos || act.totalInscritos || 0);
  });

  document.getElementById("kpiTotalActividades").textContent = Actividades.length;
  document.getElementById("kpiProximas").textContent = proximas;
  document.getElementById("kpiTotalRecaudado").textContent =
    "$ " + totalRecaudado.toLocaleString("es-CO");
  document.getElementById("kpiInscripciones").textContent = totalInscritos;
}

async function cargarActividades() {
  try {
    const resultado = await solicitarApi("GET");
    Administrador = resultado.rol === "admin";

    configurarAcciones();
    Actividades = resultado.actividades || [];
    actualizarKPIs();
    mostrarActividades();
  } catch (error) {
    alert("Error al cargar las actividades: " + error.message);
  }
}

function mostrarActividades() {
  listaActividades.replaceChildren();

  const textoFiltro = buscadorActividad.value.trim().toLowerCase();
  const estadoSeleccionado = filtroEstado.value;

  const actividadesFiltradas = Actividades.filter((actividad) => {
    const estado = obtenerEstadoActividad(actividad.fechaEvento);
    const coincideTexto =
      actividad.nombreActividad.toLowerCase().includes(textoFiltro) ||
      actividad.municipio.toLowerCase().includes(textoFiltro);
    const coincideEstado =
      estadoSeleccionado === "todas" || estado === estadoSeleccionado;

    return coincideTexto && coincideEstado;
  });

  if (actividadesFiltradas.length === 0) {
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = Administrador ? 7 : 6;
    celda.className = "text-center py-4 text-muted";
    celda.textContent = "No hay actividades disponibles.";
    fila.append(celda);
    listaActividades.append(fila);
    return;
  }

  actividadesFiltradas.forEach((actividad) => {
    const fila = document.createElement("tr");
    const estado = obtenerEstadoActividad(actividad.fechaEvento);

    const celdaNombre = crearCelda(actividad.nombreActividad);
    celdaNombre.classList.add("fw-semibold");

    const celdaFecha = crearCelda(actividad.fechaEvento);
    const celdaMunicipio = crearCelda(actividad.municipio);

    const celdaEstado = document.createElement("td");
    celdaEstado.className = "py-3 px-3";
    const badge = document.createElement("span");
    badge.className =
      estado === "Próxima"
        ? "badge bg-success badge-estado"
        : "badge bg-secondary badge-estado";
    badge.textContent = estado;
    celdaEstado.append(badge);

    const celdaInscritos = crearCelda(
      actividad.inscritos ?? actividad.totalInscritos ?? 0
    );
    celdaInscritos.classList.add("text-center");

    const celdaRecaudado = document.createElement("td");
    celdaRecaudado.className = "py-3 px-3";
    if (actividad.totalRecaudado === null || actividad.totalRecaudado === "") {
      celdaRecaudado.classList.add("fst-italic", "text-muted");
      celdaRecaudado.textContent = "Pendiente";
    } else {
      celdaRecaudado.textContent = Number(
        actividad.totalRecaudado
      ).toLocaleString("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0,
      });
    }

    fila.append(
      celdaNombre,
      celdaFecha,
      celdaMunicipio,
      celdaEstado,
      celdaInscritos,
      celdaRecaudado
    );

    if (Administrador) {
      const acciones = document.createElement("td");
      acciones.className = "py-3 px-3 text-center text-nowrap";

      const botonVerInscritos = document.createElement("button");
      botonVerInscritos.type = "button";
      botonVerInscritos.className = "btn btn-outline-success btn-action me-1";
      botonVerInscritos.title = "Ver inscritos";
      botonVerInscritos.innerHTML = '<i class="bi bi-people-fill"></i>';
      botonVerInscritos.addEventListener("click", () => verInscritos(actividad));

      const botonEditar = document.createElement("button");
      botonEditar.type = "button";
      botonEditar.className = "btn btn-outline-primary btn-action me-1";
      botonEditar.title = "Editar";
      botonEditar.innerHTML = '<i class="bi bi-pencil-square"></i>';
      botonEditar.addEventListener("click", () => abrirEdicion(actividad));

      const botonEliminar = document.createElement("button");
      botonEliminar.type = "button";
      botonEliminar.className = "btn btn-outline-danger btn-action";
      botonEliminar.title = "Eliminar";
      botonEliminar.innerHTML = '<i class="bi bi-trash"></i>';
      botonEliminar.addEventListener("click", () => eliminarActividad(actividad));

      acciones.append(botonVerInscritos, botonEditar, botonEliminar);
      fila.append(acciones);
    }

    listaActividades.append(fila);
  });
}

function crearCelda(texto) {
  const celda = document.createElement("td");
  celda.className = "py-3 px-3";
  celda.textContent = texto;
  return celda;
}

function configurarAcciones() {
  if (accionesConfiguradas) return;

  const botonNueva = document.getElementById("nuevaActividad");
  const encabezadoAcciones = document.getElementById("encabezadoAcciones");

  if (Administrador) {
    botonNueva.classList.remove("d-none");
    encabezadoAcciones.classList.remove("d-none");
  } else {
    botonNueva.classList.add("d-none");
    encabezadoAcciones.classList.add("d-none");
  }
  accionesConfiguradas = true;
}

buscadorActividad.addEventListener("input", mostrarActividades);
filtroEstado.addEventListener("change", mostrarActividades);

document.getElementById("nuevaActividad").addEventListener("click", () => {
  formActividad.reset();
  document.getElementById("idActividad").value = "";
  document.getElementById("tituloModalActividad").textContent = "Nueva actividad";
  document.getElementById("btnGuardar").textContent = "Guardar";
});

function abrirEdicion(actividad) {
  formActividad.reset();
  document.getElementById("idActividad").value = actividad.idActividad;
  document.getElementById("nombreActividad").value = actividad.nombreActividad;
  document.getElementById("fecha").value = actividad.fechaEvento;
  document.getElementById("municipio").value = actividad.municipio;
  document.getElementById("totalRecaudado").value = actividad.totalRecaudado ?? "";

  document.getElementById("tituloModalActividad").textContent = "Editar actividad";
  document.getElementById("btnGuardar").textContent = "Guardar cambios";
  modalActividad.show();
}

async function eliminarActividad(actividad) {
  const confirmar = window.confirm(
    `¿Deseas eliminar la actividad "${actividad.nombreActividad}"?`
  );
  if (!confirmar) return;

  try {
    await solicitarApi("DELETE", { idActividad: actividad.idActividad });
    await cargarActividades();
    alert("Actividad eliminada correctamente");
  } catch (error) {
    alert(error.message);
  }
}

async function verInscritos(actividad) {
  const tbody = document.getElementById("listaPersonasInscritas");
  document.getElementById("tituloModalInscritos").textContent =
    `Inscritos en: ${actividad.nombreActividad}`;
  tbody.innerHTML = `<tr><td colspan="3" class="text-center py-3">Cargando...</td></tr>`;

  const modalInscritos = new bootstrap.Modal(document.getElementById("modalInscritos"));
  modalInscritos.show();

  try {
    const resp = await fetch(
      `../Modelo/inscribir_Asociados.php?idActividad=${actividad.idActividad}`
    );
    const data = await resp.json();

    if (!data.success) {
      tbody.innerHTML = `<tr><td colspan="3" class="text-center text-danger py-3">${data.mensaje}</td></tr>`;
      return;
    }

    if (data.inscritos.length === 0) {
      tbody.innerHTML = `<tr><td colspan="3" class="text-center text-muted py-3">Aún no hay asociados inscritos.</td></tr>`;
      return;
    }

    tbody.innerHTML = "";
    data.inscritos.forEach((persona) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="px-3 fw-semibold">${persona.documento}</td>
        <td>${persona.nombreCompleto}</td>
        <td class="small text-muted">${persona.fechaInscripcion}</td>
      `;
      tbody.appendChild(tr);
    });
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="3" class="text-center text-danger py-3">Error: ${error.message}</td></tr>`;
  }
}

formActividad.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const idActividad = document.getElementById("idActividad").value;
  const total = document.getElementById("totalRecaudado").value;

  const datos = {
    nombreActividad: document.getElementById("nombreActividad").value.trim(),
    fechaEvento: document.getElementById("fecha").value,
    municipio: document.getElementById("municipio").value.trim(),
    totalRecaudado: total === "" ? null : Number(total),
  };

  if (idActividad) {
    datos.idActividad = Number(idActividad);
  }

  try {
    await solicitarApi(idActividad ? "PUT" : "POST", datos);
    modalActividad.hide();
    formActividad.reset();
    alert(
      idActividad
        ? "Actividad actualizada correctamente"
        : "Actividad creada correctamente"
    );
    await cargarActividades();
  } catch (error) {
    alert(error.message);
  }
});

cargarActividades();