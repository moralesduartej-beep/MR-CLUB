<?php
session_start();
header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . '/../Config/conexion.php';

try {
    if (!isset($_SESSION["documento"])) {
        http_response_code(401);
        throw new Exception("Inicia sesión para continuar");
    }

    $conexionDB = new Conexion();
    $db = $conexionDB->conectar();

    $metodo = $_SERVER["REQUEST_METHOD"];

    // GET: Consultar quiénes están inscritos en una actividad (Para el Administrador)
    if ($metodo === "GET") {
        $idActividad = filter_var($_GET["idActividad"] ?? null, FILTER_VALIDATE_INT);
        if (!$idActividad) {
            throw new Exception("ID de actividad no válido");
        }

        $sql = "SELECT a.*, aa.idParticipacion
                FROM actividades_asociado aa
                INNER JOIN asociados a ON aa.idAsociado = a.idAsociado
                WHERE aa.idActividad = :idActividad
                ORDER BY aa.idParticipacion ASC";

        $stmt = $db->prepare($sql);
        $stmt->execute([":idActividad" => $idActividad]);
        $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $inscritos = [];
        foreach ($filas as $f) {
            $nombre = $f['nombre'] ?? $f['nombres'] ?? $f['nombreCompleto'] ?? $f['nombreAsociado'] ?? '';
            $apellido = $f['apellido'] ?? $f['apellidos'] ?? '';
            $nombreFinal = trim($nombre . ' ' . $apellido);

            $inscritos[] = [
                "documento" => $f['documento'] ?? 'N/A',
                "nombreCompleto" => $nombreFinal !== '' ? $nombreFinal : 'Asociado #' . ($f['idAsociado'] ?? ''),
                "fechaInscripcion" => "Inscrito"
            ];
        }

        echo json_encode([
            "success" => true,
            "inscritos" => $inscritos
        ]);
        exit;
    }

    // POST: Inscribir o cancelar inscripción del asociado
    if ($metodo === "POST") {
        $datos = json_decode(file_get_contents("php://input"), true);
        $idActividad = filter_var($datos["idActividad"] ?? null, FILTER_VALIDATE_INT);

        if (!$idActividad) {
            throw new Exception("Actividad no válida");
        }

        $stmtUser = $db->prepare("SELECT idAsociado FROM asociados WHERE documento = :documento LIMIT 1");
        $stmtUser->execute([":documento" => $_SESSION["documento"]]);
        $asociado = $stmtUser->fetch(PDO::FETCH_ASSOC);

        if (!$asociado) {
            throw new Exception("No se encontró el asociado con documento " . $_SESSION["documento"]);
        }

        $idAsociado = $asociado["idAsociado"];

        $stmtCheck = $db->prepare("SELECT idParticipacion FROM actividades_asociado WHERE idActividad = :idActividad AND idAsociado = :idAsociado");
        $stmtCheck->execute([":idActividad" => $idActividad, ":idAsociado" => $idAsociado]);

        if ($stmtCheck->fetch()) {
            $stmtDel = $db->prepare("DELETE FROM actividades_asociado WHERE idActividad = :idActividad AND idAsociado = :idAsociado");
            $stmtDel->execute([":idActividad" => $idActividad, ":idAsociado" => $idAsociado]);

            echo json_encode([
                "success" => true,
                "inscrito" => false,
                "mensaje" => "Inscripción cancelada"
            ]);
        } else {
            $stmtIns = $db->prepare("INSERT INTO actividades_asociado (idAsociado, idActividad) VALUES (:idAsociado, :idActividad)");
            $stmtIns->execute([":idAsociado" => $idAsociado, ":idActividad" => $idActividad]);

            echo json_encode([
                "success" => true,
                "inscrito" => true,
                "mensaje" => "¡Te has inscrito correctamente!"
            ]);
        }
        exit;
    }
} catch (Throwable $e) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "mensaje" => $e->getMessage()
    ]);
}