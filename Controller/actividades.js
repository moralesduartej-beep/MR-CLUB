const listaActividades = document.getElementById("listaActividades");
const formActividad = document.getElementById("formActividad");
const elementoModal = document.getElementById("modalActividad");
const modalActividad = new bootstrap.Modal(elementoModal);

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
    window.location.href = "Login.html";
    return;
  }
  if (!respuesta.ok || !resultado.success) {
    throw new Error(resultado.mensaje || "Error en la solicitud");
  }
  return resultado;
}

async function cargarActividades() {
  try {
    const resultado = await solicitarApi("GET");
    Administrador = resultado.rol === "admin";

    configurarAcciones();
    Actividades = resultado.actividades || [];
    mostrarActividades();
  } catch (error) {
    alert("Error al cargar las actividades: " + error.message);
  }
}

function mostrarActividades() {
  listaActividades.replaceChildren();

  if (Actividades.length === 0) {
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = Administrador ? 5 : 4;
    celda.className = "text-center py-4 text-muted";
    celda.textContent = "No hay actividades disponibles.";
    fila.append(celda);
    listaActividades.append(fila);
    return;
  }

  Actividades.forEach((actividad) => {
    const fila = document.createElement("tr");
    fila.append(
      crearCelda(actividad.nombreActividad),
      crearCelda(actividad.fechaEvento),
      crearCelda(actividad.municipio),
      crearCelda(
        actividad.totalRecaudado === null || actividad.totalRecaudado === ""
          ? "Pendiente"
          : Number(actividad.totalRecaudado).toLocaleString("es-CO", {
              style: "currency",
              currency: "COP",
            })
      )
    );

    if (Administrador) {
      const acciones = document.createElement("td");
      acciones.className = "py-3 px-3 text-center text-nowrap";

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

      acciones.append(botonEditar, botonEliminar);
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