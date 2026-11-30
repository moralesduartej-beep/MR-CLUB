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

    $rol = $_SESSION["rol"];
    $metodo = $_SERVER["REQUEST_METHOD"];
    $conexionDB = new Conexion();
    $conexion = $conexionDB->conectar();

    // ==================== FLUJO DEL ASOCIADO ====================
    if ($rol !== "admin") {
        // Buscar idAsociado usando el documento de sesión
        $stmtAsoc = $conexion->prepare("SELECT idAsociado, estado FROM asociados WHERE documento = :doc");
        $stmtAsoc->execute([":doc" => $_SESSION["documento"]]);
        $asociado = $stmtAsoc->fetch(PDO::FETCH_ASSOC);

        if (!$asociado) {
            http_response_code(404);
            throw new Exception("Asociado no encontrado");
        }

        if ($metodo === "GET") {
            $sql = "SELECT idPrestamo, valorPrestamo, tasaInteres, numeroCuotas, fechaPrestamo, estado
                    FROM prestamos
                    WHERE idAsociado = :idAsociado
                    ORDER BY idPrestamo DESC";
            $stmt = $conexion->prepare($sql);
            $stmt->execute([":idAsociado" => $asociado["idAsociado"]]);

            echo json_encode([
                "success" => true,
                "misPrestamos" => $stmt->fetchAll(PDO::FETCH_ASSOC)
            ]);
            exit;
        }

        if ($metodo === "POST") {
            if (($asociado["estado"] ?? "Activo") !== "Activo") {
                http_response_code(403);
                throw new Exception("Tu cuenta está inactiva y no puede solicitar préstamos");
            }

            $entrada = json_decode(file_get_contents("php://input"), true);
            $valor  = $entrada["valorPrestamo"] ?? null;
            $cuotas = filter_var($entrada["numeroCuotas"] ?? null, FILTER_VALIDATE_INT, ["options" => ["min_range" => 1, "max_range" => 48]]);
            $tasa   = 1.5;

            if (!is_numeric($valor) || $valor <= 0 || $valor > 9999999999) {
                http_response_code(400);
                throw new Exception("Ingresa un monto válido");
            }
            if ($cuotas === false) {
                http_response_code(400);
                throw new Exception("Ingresa un plazo válido (1 a 48 meses)");
            }

            $sql = "INSERT INTO prestamos (valorPrestamo, tasaInteres, numeroCuotas, fechaPrestamo, idAsociado, estado)
                    VALUES (:valor, :tasa, :cuotas, CURDATE(), :idAsociado, 'Pendiente')";
            $stmt = $conexion->prepare($sql);
            $stmt->execute([
                ":valor"      => (float) $valor,
                ":tasa"       => $tasa,
                ":cuotas"     => $cuotas,
                ":idAsociado" => $asociado["idAsociado"]
            ]);

            http_response_code(201);
            echo json_encode(["success" => true, "mensaje" => "Solicitud enviada. Queda pendiente de aprobación."]);
            exit;
        }

        http_response_code(405);
        throw new Exception("Método no permitido");
    }

    // ==================== FLUJO DEL ADMINISTRADOR ====================
    if ($metodo === "GET") {
        $sqlSol = "SELECT pr.idPrestamo, a.nombres, a.apellidos, a.documento,
                          pr.valorPrestamo, pr.tasaInteres, pr.numeroCuotas, pr.fechaPrestamo, pr.estado
                   FROM prestamos pr
                   INNER JOIN asociados a ON a.idAsociado = pr.idAsociado
                   WHERE pr.estado = 'Pendiente'
                   ORDER BY pr.fechaPrestamo ASC, pr.idPrestamo ASC";
        $stmtSol = $conexion->prepare($sqlSol);
        $stmtSol->execute();

        $sqlPres = "SELECT pr.idPrestamo, a.nombres, a.apellidos, a.documento,
                           pr.valorPrestamo, pr.tasaInteres, pr.numeroCuotas, pr.fechaPrestamo, pr.estado,
                           COALESCE(SUM(p.valorCuota), 0) AS totalPagado,
                           COUNT(p.idPago) AS cuotasPagadas
                    FROM prestamos pr
                    INNER JOIN asociados a ON a.idAsociado = pr.idAsociado
                    LEFT JOIN pagos_cuotas p ON p.idPrestamo = pr.idPrestamo
                    WHERE pr.estado IN ('Activo', 'Pagado')
                    GROUP BY pr.idPrestamo, a.nombres, a.apellidos, a.documento,
                             pr.valorPrestamo, pr.tasaInteres, pr.numeroCuotas, pr.fechaPrestamo, pr.estado
                    ORDER BY pr.fechaPrestamo DESC, pr.idPrestamo DESC";
        $stmtPres = $conexion->prepare($sqlPres);
        $stmtPres->execute();

        echo json_encode([
            "success" => true,
            "solicitudes" => $stmtSol->fetchAll(PDO::FETCH_ASSOC),
            "prestamos" => $stmtPres->fetchAll(PDO::FETCH_ASSOC)
        ]);
        exit;
    }

    if ($metodo === "PUT") {
        $entrada = json_decode(file_get_contents("php://input"), true);
        $idPrestamo = filter_var($entrada["idPrestamo"] ?? null, FILTER_VALIDATE_INT, ["options" => ["min_range" => 1]]);
        $estado = $entrada["estado"] ?? "";

        if ($idPrestamo === false || !in_array($estado, ["Activo", "Rechazado"], true)) {
            http_response_code(400);
            throw new Exception("Datos inválidos para actualizar la solicitud");
        }

        $sqlUpdate = "UPDATE prestamos SET estado = :estado, fechaPrestamo = CURDATE() WHERE idPrestamo = :idPrestamo";
        $stmt = $conexion->prepare($sqlUpdate);
        $stmt->execute([
            ":estado" => $estado,
            ":idPrestamo" => $idPrestamo
        ]);

        $msg = $estado === "Activo" ? "Solicitud aprobada correctamente" : "Solicitud rechazada";
        echo json_encode(["success" => true, "mensaje" => $msg]);
        exit;
    }

    if ($metodo === "POST") {
        $entrada = json_decode(file_get_contents("php://input"), true);
        if (!is_array($entrada)) {
            http_response_code(400);
            throw new Exception("Datos inválidos");
        }

        $idAsociado = filter_var($entrada["idAsociado"] ?? null, FILTER_VALIDATE_INT, ["options" => ["min_range" => 1]]);
        $valor      = $entrada["valorPrestamo"] ?? null;
        $cuotas     = filter_var($entrada["numeroCuotas"] ?? null, FILTER_VALIDATE_INT, ["options" => ["min_range" => 1, "max_range" => 360]]);
        $tasa       = $entrada["tasaInteres"] ?? null;

        if ($idAsociado === false) {
            http_response_code(400);
            throw new Exception("Selecciona un asociado válido");
        }
        if (!is_numeric($valor) || $valor <= 0 || $valor > 9999999999) {
            http_response_code(400);
            throw new Exception("Ingresa un monto válido");
        }
        if ($cuotas === false) {
            http_response_code(400);
            throw new Exception("Ingresa un plazo válido (1 a 360 meses)");
        }
        if (!is_numeric($tasa) || $tasa < 0 || $tasa > 999) {
            http_response_code(400);
            throw new Exception("Ingresa una tasa de interés válida");
        }

        $verificar = $conexion->prepare("SELECT estado FROM asociados WHERE idAsociado = :idAsociado");
        $verificar->execute([":idAsociado" => $idAsociado]);
        $estadoAsociado = $verificar->fetchColumn();

        if (!$estadoAsociado) {
            http_response_code(404);
            throw new Exception("El asociado no existe");
        }
        if ($estadoAsociado !== "Activo") {
            http_response_code(400);
            throw new Exception("No se puede aprobar un préstamo a un asociado inactivo");
        }

        $sql = "INSERT INTO prestamos (valorPrestamo, tasaInteres, numeroCuotas, fechaPrestamo, idAsociado, estado)
                VALUES (:valor, :tasa, :cuotas, CURDATE(), :idAsociado, 'Activo')";
        $consulta = $conexion->prepare($sql);
        $consulta->execute([
            ":valor"      => (float) $valor,
            ":tasa"       => (float) $tasa,
            ":cuotas"     => $cuotas,
            ":idAsociado" => $idAsociado
        ]);

        http_response_code(201);
        echo json_encode(["success" => true, "mensaje" => "Préstamo aprobado correctamente"]);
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