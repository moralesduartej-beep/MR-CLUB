const formulario = document.getElementById('formAsociado');
const listaAsociados = document.getElementById('listaAsociados');

// Normaliza los nombres de los campos para que funcionen tanto Registro.html como Asociados.html
function normalizarDatosAsociado(raw) {
    return {
        documento: raw.documento || raw.Documento || '',
        nombres: raw.nombres || raw.Nombres || '',
        apellidos: raw.apellidos || raw.Apellidos || '',
        fechaNacimiento: raw.fechaNacimiento || raw.FechaNacimiento || '',
        direccionResidencia: raw.direccionResidencia || raw.DirecciónDeResidencia || '',
        ciudad: raw.ciudad || raw.Ciudad || '',
        telefono: raw.telefono || raw.Telefono || '',
        email: raw.email || raw.Email || '',
        Contraseña: raw.Contraseña || '',
        genero: raw.genero || raw.Genero || ''
    };
}

formulario.addEventListener('submit', async function (event) {
    event.preventDefault();

    const botonGuardar = formulario.querySelector('button[type="submit"]');
    const mensajeRegistro = document.getElementById('MensajeRegistro');
    const datosCrudos = Object.fromEntries(new FormData(formulario).entries());

    if (datosCrudos.Contraseña !== datosCrudos.ConfirmarContraseña) {
        mensajeRegistro.textContent = "Las contraseñas no coinciden.";
        return;
    }

    const asociado = normalizarDatosAsociado(datosCrudos);
    botonGuardar.disabled = true;
    mensajeRegistro.textContent = "Guardando...";

    try {
        const respuesta = await fetch(formulario.action, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(asociado)
        });

        const resultado = await respuesta.json();
        mensajeRegistro.textContent = resultado.message || resultado.mensaje;

        if (respuesta.ok && resultado.success) {
            formulario.reset();
            if (listaAsociados) {
                cargarTablaAsociados();
            }
        }
    } catch (error) {
        console.error("Error al enviar el formulario:", error);
        mensajeRegistro.textContent = "Error al enviar el formulario.";
    } finally {
        botonGuardar.disabled = false;
    }
});

// ===== Cargar listado de asociados y permitir cambiar Activo/Inactivo =====
async function cargarTablaAsociados() {
    if (!listaAsociados) return;

    try {
        const respuesta = await fetch('../Modelo/listarasociados.php');
        const resultado = await respuesta.json();

        listaAsociados.replaceChildren();

        if (!resultado.success || !resultado.asociados || resultado.asociados.length === 0) {
            listaAsociados.innerHTML = `<tr><td colspan="6" style="text-align:center;">No hay asociados registrados.</td></tr>`;
            return;
        }

        resultado.asociados.forEach((asoc) => {
            const estadoActual = asoc.estado || 'Activo';
            const esActivo = estadoActual === 'Activo';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${asoc.documento}</td>
                <td>${asoc.nombres} ${asoc.apellidos}</td>
                <td>${asoc.telefono || ''}</td>
                <td>${asoc.ciudad || ''}</td>
                <td>
                    <button type="button" class="btn-estado" style="
                        padding: 4px 12px;
                        border-radius: 15px;
                        font-weight: bold;
                        cursor: pointer;
                        border: 1px solid ${esActivo ? '#10b981' : '#ef4444'};
                        background-color: ${esActivo ? '#d1fae5' : '#fee2e2'};
                        color: ${esActivo ? '#065f46' : '#991b1b'};
                    " title="Clic para cambiar estado">
                        ${estadoActual}
                    </button>
                </td>
                <td>
                    <button type="button" class="btn-primary btn-toggle-estado" style="padding: 4px 8px; font-size: 0.8rem;">
                        ${esActivo ? 'Inactivar' : 'Activar'}
                    </button>
                </td>
            `;

            const cambiarEstado = async () => {
                const nuevoEstado = esActivo ? 'Inactivo' : 'Activo';
                try {
                    const res = await fetch('../Modelo/listarasociados.php', {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ idAsociado: asoc.idAsociado, estado: nuevoEstado })
                    });
                    const data = await res.json();
                    if (data.success) {
                        cargarTablaAsociados();
                    } else {
                        alert(data.mensaje || 'No se pudo actualizar el estado');
                    }
                } catch (err) {
                    alert('Error de conexión al actualizar estado');
                }
            };

            tr.querySelector('.btn-estado').addEventListener('click', cambiarEstado);
            tr.querySelector('.btn-toggle-estado').addEventListener('click', cambiarEstado);

            listaAsociados.appendChild(tr);
        });
    } catch (error) {
        console.error("Error al listar asociados:", error);
    }
}

if (listaAsociados) {
    cargarTablaAsociados();
}