<?php
require_once __DIR__ . '/../Config/conexion.php';

class asociados
{
    private $documento;
    private $nombres;
    private $apellidos;
    private $fechaNacimiento;
    private $direccionResidencia;
    private $genero;
    private $ciudad;
    private $telefono;
    private $email;
    private $contraseña;

    private $conexion;

    public function __construct($datos)
    {
        $this->documento = $datos['documento'];
        $this->nombres = $datos['nombres'];
        $this->apellidos = $datos['apellidos'];
        $this->fechaNacimiento = $datos['fechaNacimiento'];
        $this->direccionResidencia = $datos['direccionResidencia']; 
        $this->ciudad = $datos['ciudad'];
        $this->telefono = $datos['telefono'];
        $this->email = $datos['email'];
        $this->contraseña = password_hash($datos['Contraseña'], PASSWORD_DEFAULT);
        $this->genero = $datos['genero'];

        $conexionDB = new Conexion();
        $this->conexion = $conexionDB->conectar();
    }

   public function guardar() {
        // Cambia 'contraseña' por 'contrasena' (sin ñ)
        $sql = "INSERT INTO asociados (documento, nombres, apellidos, fechaNacimiento, direccionResidencia, genero, ciudad, telefono, email, contrasena) 
                VALUES (:documento, :nombres, :apellidos, :fechaNacimiento, :direccionResidencia, :genero, :ciudad, :telefono, :email, :contrasena)";
        
        $consulta = $this->conexion->prepare($sql);
        
        return $consulta->execute([
            ':documento' => $this->documento,
            ':nombres' => $this->nombres,
            ':apellidos' => $this->apellidos,
            ':fechaNacimiento' => $this->fechaNacimiento,
            ':direccionResidencia' => $this->direccionResidencia,
            ':genero' => $this->genero,
            ':ciudad' => $this->ciudad,
            ':telefono' => $this->telefono,
            ':email' => $this->email,
            ':contrasena' => $this->contraseña
        ]);
    }
}