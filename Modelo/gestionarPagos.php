<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
header("Content-Type: application/json; charset=UTF-8");

try {
    if (!isset($_SESSION["documento"])) {
        http_response_code(401);
        throw new Exception("Inicia sesión para consultar tus pagos");
    }

    require_once __DIR__ . "/pagos.php";
    $pagos = new Pagos();
    $documento = $_SESSION["documento"];
    $metodo = $_SERVER["REQUEST_METHOD"];

    if ($metodo === "GET") {
        echo json_encode([
            "success"   => true,
            "prestamos" => $pagos->obtenerPrestamos($documento),
            "pagos"     => $pagos->obtenerPagos($documento)
        ]);
        exit;
    }

    if ($metodo === "POST") {
        $entrada = json_decode(file_get_contents("php://input"), true);
        $idPrestamo = filter_var($entrada["idPrestamo"] ?? null, FILTER_VALIDATE_INT, ["options" => ["min_range" => 1]]);
        $valorAbono = $entrada["valorAbono"] ?? null;

        if ($idPrestamo === false) {
            http_response_code(400);
            throw new Exception("Selecciona un préstamo válido para abonar");
        }
        if (!is_numeric($valorAbono) || (float)$valorAbono <= 0) {
            http_response_code(400);
            throw new Exception("Ingresa un valor de abono válido");
        }

        $pagos->registrarAbono($documento, $idPrestamo, (float)$valorAbono);

        http_response_code(201);
        echo json_encode([
            "success" => true,
            "mensaje" => "¡Abono registrado exitosamente!"
        ]);
        exit;
    }

    http_response_code(405);
    throw new Exception("Método HTTP no permitido");

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "mensaje" => "Error en la base de datos: " . $e->getMessage()]);
} catch (Exception $e) {
    if (http_response_code() < 400) {
        http_response_code(500);
    }
    echo json_encode(["success" => false, "mensaje" => $e->getMessage()]);
}