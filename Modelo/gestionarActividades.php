<?php
session_start();

header("Content-Type: application/json; charset=UTF-8");

function leerDatos()
{
    $datos = json_decode(file_get_contents("php://input"), true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        http_response_code(400);
        throw new Exception("Error al decodificar JSON: " . json_last_error_msg());
    }
    return $datos;
}

function validarActividades($datos)
{
    $nombre = $datos['nombreActividad'] ?? null;
    $fecha = $datos['fechaEvento'] ?? null;
    $municipio = $datos['municipio'] ?? null;
    $total = $datos['totalRecaudado'] ?? null;

    if (
        !is_string($nombre) || trim($nombre) === "" || strlen($nombre) > 100 ||
        !is_string($municipio) || trim($municipio) === "" || strlen($municipio) > 50 ||
        empty($fecha)
    ) {
        http_response_code(400);
        throw new Exception("Ingresa el nombre, fecha y municipio válidos");
    }

    if ($total !== null && $total !== "" && (!is_numeric($total) || $total < 0)) {
        http_response_code(400);
        throw new Exception("El total recaudado debe ser un número mayor o igual a 0");
    }

    return [
        "nombreActividad" => trim($nombre),
        "fechaEvento" => $fecha,
        "municipio" => trim($municipio),
        "totalRecaudado" => ($total === "" || $total === null) ? null : (float)$total
    ];
}

function validarid($id)
{
    $idActividades = filter_var($id, FILTER_VALIDATE_INT, ["options" => ["min_range" => 1]]);
    if ($idActividades === false) {
        http_response_code(400);
        throw new Exception("El identificador de la actividad no es válido");
    }
    return $idActividades;
}

try {
    if (!isset($_SESSION["documento"], $_SESSION["rol"])) {
        http_response_code(401);
        throw new Exception("Inicia sesión para consultar las actividades");
    }

    $metodo = $_SERVER["REQUEST_METHOD"];

    if (!in_array($metodo, ["GET", "POST", "PUT", "DELETE"], true)) {
        http_response_code(405);
        throw new Exception("Método HTTP no permitido.");
    }

    if ($metodo !== "GET" && $_SESSION["rol"] !== "admin") {
        http_response_code(403);
        throw new Exception("No tienes permisos para realizar esta acción");
    }

    require_once __DIR__ . "/Actividad.php";
    $actividad = new Actividad();

    switch ($metodo) {
        case "GET":
            $resultado = [
                "success" => true,
                "rol" => $_SESSION["rol"],
                "actividades" => $actividad->obtenerActividades($_SESSION["documento"])
            ];
            http_response_code(200);
            break;

        case "POST":
            $datos = validarActividades(leerDatos());
            $actividad->guardar($datos);
            $resultado = [
                "success" => true,
                "mensaje" => "Actividad creada exitosamente"
            ];
            http_response_code(201);
            break;

        case "PUT":
            $datosRaw = leerDatos();
            $idValidado = validarid($datosRaw["idActividad"] ?? null);
            $datos = validarActividades($datosRaw);
            $datos["idActividad"] = $idValidado;

            if (!$actividad->editar($datos)) {
                http_response_code(404);
                throw new Exception("No se encontró la actividad para editar.");
            }
            $resultado = [
                "success" => true,
                "mensaje" => "Actividad actualizada correctamente"
            ];
            http_response_code(200);
            break;

        case "DELETE":
            $datos = leerDatos();
            $idActividades = validarid($datos["idActividad"] ?? null);

            if (!$actividad->eliminar($idActividades)) {
                http_response_code(404);
                throw new Exception("No se encontró la actividad");
            }
            $resultado = [
                "success" => true,
                "mensaje" => "Actividad eliminada correctamente"
            ];
            http_response_code(200);
            break;
    }

    echo json_encode($resultado);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "mensaje" => "Error en la base de datos: " . $e->getMessage()
    ]);
} catch (Exception $e) {
    if (http_response_code() === 200) {
        http_response_code(400);
    }
    echo json_encode([
        "success" => false,
        "mensaje" => $e->getMessage()
    ]);
}