const formSolicitud = document.getElementById("formSolicitudAsociado");
const inputMonto = document.getElementById("montoSolicitud");
const inputPlazo = document.getElementById("plazoSolicitud");
const inputTasa = document.getElementById("tasaFija");
const spanCuota = document.getElementById("cuotaEstAsociado");
const spanTotal = document.getElementById("totalEstAsociado");
const tablaMisSolicitudes = document.getElementById("misSolicitudes");

function formatoPesos(valor) {
    return "$ " + Math.round(Number(valor) || 0).toLocaleString("es-CO");
}

function actualizarCalculo() {
    const P = Number(inputMonto.value) || 0;
    const n = Number(inputPlazo.value) || 0;
    const i = (Number(inputTasa.value) || 0) / 100;

    if (P <= 0 || n <= 0) {
        spanCuota.textContent = "$ 0";
        spanTotal.textContent = "$ 0";
        return;
    }
    const cuota = i === 0 ? P / n : (P * i) / (1 - Math.pow(1 + i, -n));
    spanCuota.textContent = formatoPesos(cuota);
    spanTotal.textContent = formatoPesos(cuota * n);
}

inputMonto.addEventListener("input", actualizarCalculo);
inputPlazo.addEventListener("input", actualizarCalculo);

async function cargarMisSolicitudes() {
    try {
        const res = await fetch("../Modelo/gestionarPrestamos.php");
        if (res.status === 401) {
            window.location.href = "Login.html";
            return;
        }
        const data = await res.json();
        tablaMisSolicitudes.replaceChildren();

        const lista = data.misPrestamos || [];
        if (lista.length === 0) {
            tablaMisSolicitudes.innerHTML = '<tr><td colspan="6" class="sin-datos">Aún no tienes solicitudes de préstamo.</td></tr>';
            return;
        }

        lista.forEach((item) => {
            const est = item.estado || "Pendiente";
            const claseBadge = {
                Pendiente: "badge-pendiente",
                Activo: "badge-activo",
                Rechazado: "badge-rechazado",
                Pagado: "badge-pagado"
            }[est] || "badge-pendiente";

            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${item.idPrestamo}</td>
                <td>${item.fechaPrestamo || ""}</td>
                <td>${formatoPesos(item.valorPrestamo)}</td>
                <td>${item.numeroCuotas} meses</td>
                <td>${item.tasaInteres}%</td>
                <td><span class="badge ${claseBadge}">${est === "Activo" ? "Aprobado / Activo" : est}</span></td>
            `;
            tablaMisSolicitudes.appendChild(tr);
        });
    } catch (error) {
        console.error(error);
    }
}

formSolicitud.addEventListener("submit", async (e) => {
    e.preventDefault();
    const boton = formSolicitud.querySelector("button[type='submit']");
    boton.disabled = true;

    try {
        const res = await fetch("../Modelo/gestionarPrestamos.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                valorPrestamo: Number(inputMonto.value),
                numeroCuotas: Number(inputPlazo.value),
                tasaInteres: Number(inputTasa.value)
            })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
            throw new Error(data.mensaje || "No se pudo enviar la solicitud");
        }
        alert(data.mensaje);
        formSolicitud.reset();
        inputTasa.value = "1.5";
        actualizarCalculo();
        cargarMisSolicitudes();
    } catch (error) {
        alert(error.message);
    } finally {
        boton.disabled = false;
    }
});

cargarMisSolicitudes();