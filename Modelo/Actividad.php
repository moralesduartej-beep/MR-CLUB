<?php

require_once __DIR__ . '/../Config/conexion.php';

class Actividad
{
    private $conexion;

    public function __construct()
    {
        $conexionDB = new Conexion();
        $this->conexion = $conexionDB->conectar();
    }

    public function obtenerActividades($documento = '')
    {
        $sql = "SELECT a.*,
                (SELECT COUNT(*) FROM actividades_asociado aa WHERE aa.idActividad = a.idActividad) AS inscritos,
                (SELECT COUNT(*) FROM actividades_asociado aa
                 INNER JOIN asociados asoc ON aa.idAsociado = asoc.idAsociado
                 WHERE aa.idActividad = a.idActividad AND asoc.documento = :documento) AS yaInscrito
                FROM actividades a
                ORDER BY a.fechaEvento ASC";

        $consulta = $this->conexion->prepare($sql);
        $consulta->bindParam(':documento', $documento);
        $consulta->execute();
        return $consulta->fetchAll(PDO::FETCH_ASSOC);
    }

    public function guardar($datos)
    {
        $sql = "INSERT INTO actividades (nombreActividad, fechaEvento, municipio, totalRecaudado)
                VALUES (:nombreActividad, :fechaEvento, :municipio, :totalRecaudado)";
        $consulta = $this->conexion->prepare($sql);
        return $consulta->execute([
            ":nombreActividad" => $datos['nombreActividad'],
            ":fechaEvento" => $datos['fechaEvento'],
            ":municipio" => $datos['municipio'],
            ":totalRecaudado" => $datos['totalRecaudado'],
        ]);
    }

    public function eliminar($idActividad)
    {
        $sql = "DELETE FROM actividades WHERE idActividad = :idActividad";
        $consulta = $this->conexion->prepare($sql);
        $consulta->execute([':idActividad' => $idActividad]);
        return $consulta->rowCount() > 0;
    }

    public function editar($datos)
    {
        $sql = "UPDATE actividades 
                SET nombreActividad = :nombreActividad, 
                    fechaEvento = :fechaEvento, 
                    municipio = :municipio, 
                    totalRecaudado = :totalRecaudado 
                WHERE idActividad = :idActividad";
        $consulta = $this->conexion->prepare($sql);
        $consulta->execute([
            ":nombreActividad" => $datos['nombreActividad'],
            ":fechaEvento" => $datos['fechaEvento'],
            ":municipio" => $datos['municipio'],
            ":totalRecaudado" => $datos['totalRecaudado'],
            ":idActividad" => $datos['idActividad'],
        ]);

        if ($consulta->rowCount() > 0) {
            return true;
        }

        $verificar = $this->conexion->prepare("SELECT 1 FROM actividades WHERE idActividad = :idActividad");
        $verificar->execute([':idActividad' => $datos['idActividad']]);
        return (bool)$verificar->rowCount();
    }
}