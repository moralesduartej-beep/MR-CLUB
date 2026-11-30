<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . '/../Config/conexion.php';

try {
    if (!isset($_SESSION["documento"], $_SESSION["rol"])) {
        http_response_code(401);
        throw new Exception("Inicia sesión para continuar");
    }
    if ($_SESSION["rol"] !== "admin") {
        http_response_code(403);
        throw new Exception("No tienes permisos para ver esta lista");
    }

    $conexionDB = new Conexion();
    $conexion = $conexionDB->conectar();

    // Si llega una petición PUT, actualizamos el estado del asociado
    if ($_SERVER["REQUEST_METHOD"] === "PUT") {
        $datos = json_decode(file_get_contents("php://input"), true);

        if (!is_array($datos) || empty($datos["idAsociado"]) || empty($datos["estado"])) {
            http_response_code(400);
            throw new Exception("Datos incompletos para cambiar el estado");
        }

        if (!in_array($datos["estado"], ["Activo", "Inactivo"], true)) {
            http_response_code(400);
            throw new Exception("Estado no válido");
        }

        $sqlUpdate = "UPDATE asociados SET estado = :estado WHERE idAsociado = :idAsociado";
        $stmt = $conexion->prepare($sqlUpdate);
        $stmt->execute([
            ':estado' => $datos["estado"],
            ':idAsociado' => (int)$datos["idAsociado"]
        ]);

        echo json_encode(["success" => true, "mensaje" => "Estado actualizado correctamente"]);
        exit;
    }

    // Si es GET, listamos los asociados incluyendo su estado
    $sql = "SELECT idAsociado, documento, nombres, apellidos, telefono, ciudad, estado
            FROM asociados
            ORDER BY nombres ASC, apellidos ASC";
    $consulta = $conexion->prepare($sql);
    $consulta->execute();

    echo json_encode([
        "success" => true,
        "asociados" => $consulta->fetchAll(PDO::FETCH_ASSOC)
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "mensaje" => "Error en la base de datos: " . $e->getMessage()]);
} catch (Exception $e) {
    if (http_response_code() < 400) {
        http_response_code(400);
    }
    echo json_encode(["success" => false, "mensaje" => $e->getMessage()]);
}