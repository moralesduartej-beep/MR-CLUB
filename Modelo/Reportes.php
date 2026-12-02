<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . '/../Config/conexion.php';

try {
    if ($_SERVER["REQUEST_METHOD"] !== "POST") {
        http_response_code(405);
        throw new Exception("Método HTTP no permitido");
    }

    $entrada = json_decode(file_get_contents("php://input"), true);
    $tipo = (int)($entrada["tipo"] ?? 0);
    $dato = trim($entrada["dato"] ?? "");
    $fechaInicio = trim($entrada["fechaInicio"] ?? "");
    $fechaFin = trim($entrada["fechaFin"] ?? "");

    $conexionDB = new Conexion();
    $conexion = $conexionDB->conectar();

    $columnas = [];
    $filas = [];

    switch ($tipo) {
        case 1: // 1. Todos los asociados
            $stmt = $conexion->query("SELECT documento AS Documento, nombres AS Nombres, apellidos AS Apellidos, fechaNacimiento AS 'Fecha Nacimiento', direccionResidencia AS Dirección, genero AS Género, ciudad AS Ciudad, telefono AS Teléfono, email AS Email, estado AS Estado FROM asociados");
            $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            break;

        case 2: // 2. Mujeres pertenecientes al Club
            $stmt = $conexion->query("SELECT documento AS Documento, nombres AS Nombres, apellidos AS Apellidos, fechaNacimiento AS 'Fecha Nacimiento', ciudad AS Ciudad, telefono AS Teléfono, email AS Email FROM asociados WHERE UPPER(genero) = 'FEMENINO'");
            $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            break;

        case 3: // 3. Cantidad de préstamos realizados
            $stmt = $conexion->query("SELECT COUNT(*) AS 'Cantidad de Préstamos Realizados' FROM prestamos");
            $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            break;

        case 4: // 4. Fecha, valor y asociado de todos los préstamos
            $stmt = $conexion->query("SELECT pr.fechaPrestamo AS 'Fecha Préstamo', pr.valorPrestamo AS 'Valor Préstamo', CONCAT(a.nombres, ' ', a.apellidos) AS Asociado, pr.estado AS Estado FROM prestamos pr INNER JOIN asociados a ON a.idAsociado = pr.idAsociado ORDER BY pr.fechaPrestamo DESC");
            $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            break;

        case 5: // 5. Préstamos en un rango de fechas
            if ($fechaInicio === "" || $fechaFin === "") {
                throw new Exception("Debes seleccionar la fecha inicial y la fecha final.");
            }
            $stmt = $conexion->prepare("SELECT pr.fechaPrestamo AS 'Fecha Préstamo', pr.valorPrestamo AS 'Valor Préstamo', CONCAT(a.nombres, ' ', a.apellidos) AS Asociado, pr.estado AS Estado FROM prestamos pr INNER JOIN asociados a ON a.idAsociado = pr.idAsociado WHERE pr.fechaPrestamo BETWEEN :inicio AND :fin ORDER BY pr.fechaPrestamo ASC");
            $stmt->execute([":inicio" => $fechaInicio, ":fin" => $fechaFin]);
            $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            break;

        case 6: // 6. Asociados con residencia en Sogamoso
            $stmt = $conexion->query("SELECT documento AS Documento, nombres AS Nombres, apellidos AS Apellidos, direccionResidencia AS Dirección, ciudad AS Ciudad, telefono AS Teléfono, email AS Email FROM asociados WHERE ciudad = 'Sogamoso'");
            $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            break;

        case 7: // 7. Préstamos realizados a un asociado por cédula
            if ($dato === "") {
                throw new Exception("Ingresa el número de cédula del asociado.");
            }
            $stmt = $conexion->prepare("SELECT pr.idPrestamo AS 'Código', pr.fechaPrestamo AS 'Fecha', pr.valorPrestamo AS 'Valor Préstamo', pr.tasaInteres AS 'Tasa (%)', pr.numeroCuotas AS 'Cuotas', pr.estado AS 'Estado' FROM prestamos pr INNER JOIN asociados a ON a.idAsociado = pr.idAsociado WHERE a.documento = :doc");
            $stmt->execute([":doc" => $dato]);
            $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            break;

        case 8: // 8. Total de dinero pagado por un asociado por cédula
            if ($dato === "") {
                throw new Exception("Ingresa el número de cédula del asociado.");
            }
            $stmt = $conexion->prepare("SELECT a.documento AS Documento, CONCAT(a.nombres, ' ', a.apellidos) AS Asociado, COALESCE(SUM(p.valorCuota), 0) AS 'Total Dinero Pagado' FROM asociados a LEFT JOIN prestamos pr ON pr.idAsociado = a.idAsociado LEFT JOIN pagos_cuotas p ON p.idPrestamo = pr.idPrestamo WHERE a.documento = :doc GROUP BY a.idAsociado, a.documento, a.nombres, a.apellidos");
            $stmt->execute([":doc" => $dato]);
            $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            break;

        case 9: // 9. Cantidad de actividades organizadas en el 2018
            $stmt = $conexion->query("SELECT COUNT(*) AS 'Actividades Organizadas en 2018' FROM actividades WHERE YEAR(fechaEvento) = 2018");
            $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            break;

        case 10: // 10. Fecha, Nombre y total recaudado de todas las actividades
            $stmt = $conexion->query("SELECT fechaEvento AS 'Fecha Evento', nombreActividad AS 'Nombre Actividad', totalRecaudado AS 'Total Recaudado' FROM actividades ORDER BY fechaEvento DESC");
            $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            break;

        case 11: // 11. Número de actividades en las que participó un asociado por cédula
            if ($dato === "") {
                throw new Exception("Ingresa el número de cédula del asociado.");
            }
            $stmt = $conexion->prepare("SELECT a.documento AS Documento, CONCAT(a.nombres, ' ', a.apellidos) AS Asociado, COUNT(aa.idActividad) AS 'Actividades Participadas' FROM asociados a LEFT JOIN actividades_asociado aa ON aa.idAsociado = a.idAsociado WHERE a.documento = :doc GROUP BY a.idAsociado, a.documento, a.nombres, a.apellidos");
            $stmt->execute([":doc" => $dato]);
            $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            break;

        case 12: // 12. Valor de cuotas y fechas pagadas de un préstamo por código
            if ($dato === "") {
                throw new Exception("Ingresa el código (ID) del préstamo.");
            }
            $stmt = $conexion->prepare("SELECT idPago AS 'N.° Pago', idPrestamo AS 'Código Préstamo', fechaPago AS 'Fecha de Pago', valorCuota AS 'Valor Cuota Pagada' FROM pagos_cuotas WHERE idPrestamo = :id ORDER BY fechaPago ASC");
            $stmt->execute([":id" => (int)$dato]);
            $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            break;

        case 13: // 13. Actividades realizadas en Paipa
            $stmt = $conexion->query("SELECT idActividad AS 'Código', nombreActividad AS 'Actividad', fechaEvento AS 'Fecha', municipio AS 'Municipio', totalRecaudado AS 'Total Recaudado' FROM actividades WHERE municipio = 'Paipa'");
            $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            break;

        case 14: // 14. Buscar actividad por nombre y listar asociados que participaron
            if ($dato === "") {
                throw new Exception("Ingresa el nombre de la actividad a buscar.");
            }
            $stmt = $conexion->prepare("SELECT act.nombreActividad AS 'Actividad', a.documento AS 'Documento', a.nombres AS 'Nombres', a.apellidos AS 'Apellidos', a.telefono AS 'Teléfono', a.email AS 'Email', a.ciudad AS 'Ciudad' FROM actividades act INNER JOIN actividades_asociado aa ON aa.idActividad = act.idActividad INNER JOIN asociados a ON a.idAsociado = aa.idAsociado WHERE act.nombreActividad LIKE :nombre");
            $stmt->execute([":nombre" => "%" . $dato . "%"]);
            $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            break;

        default:
            http_response_code(400);
            throw new Exception("Selecciona un tipo de consulta válido.");
    }

    if (count($filas) > 0) {
        $columnas = array_keys($filas[0]);
    }

    echo json_encode([
        "success"  => true,
        "columnas" => $columnas,
        "filas"    => $filas
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "mensaje" => "Error SQL: " . $e->getMessage()]);
} catch (Exception $e) {
    if (http_response_code() < 400) {
        http_response_code(400);
    }
    echo json_encode(["success" => false, "mensaje" => $e->getMessage()]);
}