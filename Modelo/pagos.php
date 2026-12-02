<?php
require_once __DIR__ . '/../Config/conexion.php';

class Pagos {
    private $conexion;

    public function __construct() {
        $conexionDB = new Conexion();
        $this->conexion = $conexionDB->conectar();
    }

    public function obtenerPrestamos($documento) {
        // Solo traemos préstamos aprobados (Activo) o ya finalizados (Pagado)
        $sql = "SELECT pr.idPrestamo, pr.valorPrestamo, pr.tasaInteres,
                       pr.numeroCuotas, pr.fechaPrestamo, pr.estado,
                       COALESCE(SUM(p.valorCuota), 0) AS totalPagado
                FROM prestamos pr
                INNER JOIN asociados a ON a.idAsociado = pr.idAsociado
                LEFT JOIN pagos_cuotas p ON p.idPrestamo = pr.idPrestamo
                WHERE a.documento = :documento 
                  AND pr.estado IN ('Activo', 'Pagado')
                GROUP BY pr.idPrestamo, pr.valorPrestamo, pr.tasaInteres,
                         pr.numeroCuotas, pr.fechaPrestamo, pr.estado
                ORDER BY pr.idPrestamo DESC";
        $consulta = $this->conexion->prepare($sql);
        $consulta->execute([":documento" => $documento]);
        return $consulta->fetchAll(PDO::FETCH_ASSOC);
    }

    public function obtenerPagos($documento) {
        $sql = "SELECT p.idPago, p.idPrestamo, p.fechaPago, p.valorCuota
                FROM pagos_cuotas p
                INNER JOIN prestamos pr ON pr.idPrestamo = p.idPrestamo
                INNER JOIN asociados a ON a.idAsociado = pr.idAsociado
                WHERE a.documento = :documento
                ORDER BY p.idPago DESC";
        $consulta = $this->conexion->prepare($sql);
        $consulta->execute([":documento" => $documento]);
        return $consulta->fetchAll(PDO::FETCH_ASSOC);
    }

    public function registrarAbono($documento, $idPrestamo, $valorAbono) {
        // 1. Verificar que el préstamo pertenezca al asociado logueado y esté Activo
        $sqlCheck = "SELECT pr.idPrestamo, pr.valorPrestamo, pr.tasaInteres, pr.numeroCuotas,
                            COALESCE(SUM(p.valorCuota), 0) AS totalPagado
                     FROM prestamos pr
                     INNER JOIN asociados a ON a.idAsociado = pr.idAsociado
                     LEFT JOIN pagos_cuotas p ON p.idPrestamo = pr.idPrestamo
                     WHERE a.documento = :documento 
                       AND pr.idPrestamo = :idPrestamo 
                       AND pr.estado = 'Activo'
                     GROUP BY pr.idPrestamo, pr.valorPrestamo, pr.tasaInteres, pr.numeroCuotas";
        
        $stmt = $this->conexion->prepare($sqlCheck);
        $stmt->execute([
            ":documento"  => $documento,
            ":idPrestamo" => $idPrestamo
        ]);
        $prestamo = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$prestamo) {
            throw new Exception("El préstamo no existe, no te pertenece o ya está pagado.");
        }

        // 2. Calcular el saldo pendiente real (con interés francés igual que en tu JS)
        $P = (float) $prestamo["valorPrestamo"];
        $n = (int) $prestamo["numeroCuotas"];
        $i = ((float) $prestamo["tasaInteres"]) / 100;

        if ($i === 0.0) {
            $totalAPagar = $P;
        } else {
            $cuota = ($P * $i) / (1 - pow(1 + $i, -$n));
            $totalAPagar = round($cuota * $n);
        }

        $totalPagado = (float) $prestamo["totalPagado"];
        $saldoPendiente = max($totalAPagar - $totalPagado, 0);

        if ($valorAbono <= 0) {
            throw new Exception("El monto del abono debe ser mayor a $0.");
        }
        if ($valorAbono > $saldoPendiente) {
            throw new Exception("El abono supera el saldo pendiente ($ " . number_format($saldoPendiente, 0, ',', '.') . ").");
        }

        // 3. Guardar el pago y actualizar el estado del préstamo si queda en $0
        $this->conexion->beginTransaction();
        try {
            $sqlInsert = "INSERT INTO pagos_cuotas (idPrestamo, fechaPago, valorCuota)
                          VALUES (:idPrestamo, CURDATE(), :valorCuota)";
            $stmtInsert = $this->conexion->prepare($sqlInsert);
            $stmtInsert->execute([
                ":idPrestamo" => $idPrestamo,
                ":valorCuota" => $valorAbono
            ]);

            if (($totalPagado + $valorAbono) >= $totalAPagar) {
                $sqlUpdate = "UPDATE prestamos SET estado = 'Pagado' WHERE idPrestamo = :idPrestamo";
                $stmtUpdate = $this->conexion->prepare($sqlUpdate);
                $stmtUpdate->execute([":idPrestamo" => $idPrestamo]);
            }

            $this->conexion->commit();
        } catch (Exception $e) {
            $this->conexion->rollBack();
            throw $e;
        }
    }
}