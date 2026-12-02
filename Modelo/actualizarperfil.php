<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . '/../Config/conexion.php';

try {
    if (!isset($_SESSION["documento"])) {
        http_response_code(401);
        echo json_encode(["status" => "error", "message" => "Sesión no iniciada"]);
        exit;
    }

    $documento = $_SESSION["documento"];
    $conexionDB = new Conexion();
    $conexion = $conexionDB->conectar();
    $metodo = $_SERVER["REQUEST_METHOD"];

    // ===== 1. CONSULTAR DATOS DEL PERFIL ACTUAL =====
    if ($metodo === "GET") {
        $sql = "SELECT idAsociado, documento, nombres, apellidos, fechaNacimiento,
                       direccionResidencia, ciudad, telefono, email, estado
                FROM asociados
                WHERE documento = :documento
                LIMIT 1";
        $stmt = $conexion->prepare($sql);
        $stmt->execute([":documento" => $documento]);
        $usuario = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$usuario) {
            http_response_code(404);
            echo json_encode(["status" => "error", "message" => "Usuario no encontrado"]);
            exit;
        }

        echo json_encode([
            "status"  => "success",
            "usuario" => $usuario
        ]);
        exit;
    }

    // ===== 2. ACTUALIZAR DATOS DEL PERFIL =====
    if ($metodo === "POST") {
        $correo    = trim($_POST["correo"] ?? "");
        $telefono  = trim($_POST["telefono"] ?? "");
        $direccion = trim($_POST["direccion"] ?? "");
        $passNueva = $_POST["pass_nueva"] ?? "";

        if ($correo === "" || !filter_var($correo, FILTER_VALIDATE_EMAIL)) {
            http_response_code(400);
            echo json_encode(["status" => "error", "message" => "Ingresa un correo electrónico válido."]);
            exit;
        }
        if ($telefono === "") {
            http_response_code(400);
            echo json_encode(["status" => "error", "message" => "El teléfono es obligatorio."]);
            exit;
        }

        if ($passNueva !== "") {
            $hash = password_hash($passNueva, PASSWORD_DEFAULT);
            $sql = "UPDATE asociados
                    SET email = :email, telefono = :telefono, direccionResidencia = :direccion, contrasena = :contrasena
                    WHERE documento = :documento";
            $stmt = $conexion->prepare($sql);
            $stmt->execute([
                ":email"      => $correo,
                ":telefono"   => $telefono,
                ":direccion"  => $direccion,
                ":contrasena" => $hash,
                ":documento"  => $documento
            ]);
        } else {
            $sql = "UPDATE asociados
                    SET email = :email, telefono = :telefono, direccionResidencia = :direccion
                    WHERE documento = :documento";
            $stmt = $conexion->prepare($sql);
            $stmt->execute([
                ":email"     => $correo,
                ":telefono"  => $telefono,
                ":direccion" => $direccion,
                ":documento" => $documento
            ]);
        }

        echo json_encode([
            "status"  => "success",
            "message" => "Perfil actualizado correctamente."
        ]);
        exit;
    }

    http_response_code(405);
    echo json_encode(["status" => "error", "message" => "Método no permitido"]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Error en la base de datos: " . $e->getMessage()]);
}