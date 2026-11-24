const formulario = document.getElementById('FormuLogin');
formulario.addEventListener('submit', async function (e) {
    e.preventDefault();
    
    const botton = document.querySelector('button[type="submit"]');
    const mensaje = document.getElementById("mensajelogin");

    botton.disabled = true;
    try{
     const respuesta = await fetch(formulario.action, {// Enviar los datos del formulario al servidor usando fetch
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(Object.fromEntries(new FormData(formulario).entries())),// Convertir los datos del formulario en un objeto y luego a JSON
        });

        const resultado = await respuesta.json(); // Pasar la respuesta a JSON a un objeto de JavaScript

        if(!resultado.success){ // Verificar si la respuesta no es exitosa
            mensaje.textContent = "No fue posible iniciar sesión. Por favor, verifica tus credenciales";
            botton.disabled = false;// Habilitar el botón de envío nuevamente
            return;// Salir de la función si la respuesta no es exitosa
        }
        localStorage.setItem("Logueado", "true");
        localStorage.setItem("rol", resultado.rol);
        localStorage.setItem("nombre", resultado.nombre);
        window.location.href = "dashboaard.html";

    }catch (error){
         console.error("Error al iniciar sesión",error);
        mensaje.textContent = "Ocurrio un error al intentar iniciar sesión. Por favor, inténtalo de nuevo más tarde.";
    } finally{
        botton.disabled = false;
    } 
});