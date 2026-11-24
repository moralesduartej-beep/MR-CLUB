console.log("1. El archivo dashboard.js SÍ cargó");
document.addEventListener('DOMContentLoaded', () => {
    // 1. Verificar sesión (respetando la "L" mayúscula de login.js)
    const logueado = localStorage.getItem('Logueado');

    if (logueado !== 'true') {
        window.location.href = 'login.html';
        return;
    }

    // 2. Obtener datos (respetando minúsculas de login.js)
    const nombre = localStorage.getItem('nombre');
    const rol = localStorage.getItem('rol');

    // 3. Mostrar el nombre (respetando el id="NombreUsuario" del HTML)
    const nombreUsuario = document.getElementById('NombreUsuario');
    if (nombreUsuario) {
        nombreUsuario.textContent = nombre || 'Usuario';
    }

    // 4. Obtener contenedores de tarjetas
    const tarjetasAdministrador = document.getElementById('TarjetasAdministrador');
    const tarjetasAsociados = document.getElementById('TarjetasAsociados');

    // 5. Mostrar tarjetas según el rol
    if (rol === 'admin') {
        tarjetasAdministrador.classList.remove('d-none');
        tarjetasAsociados.classList.add('d-none');
    } else if (rol === 'asociados') {
        tarjetasAdministrador.classList.add('d-none');
        tarjetasAsociados.classList.remove('d-none');
    } else {
        localStorage.clear();
        window.location.href = 'login.html';
    }
});

// Función para cerrar sesión
async function cerrarSesion() {
    try {
        const respuesta = await fetch("../Modelo/cerraSesion.php", {
            method: "POST"
        });

        if (!respuesta.ok) {
            throw new Error("Error al cerrar sesión en el servidor");
        }

        localStorage.clear();
        window.location.href = 'login.html';
    } catch (error) {
        console.error("Error al cerrar sesión:", error);
    }
}