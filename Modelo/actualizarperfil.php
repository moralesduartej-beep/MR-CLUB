<?php
session_start();
header('Content-Type: application/json');
require_once '../Config/conexion.php';

// Ajusta 'id_usuario' si en tu login guardaste la sesión con otro nombre (ej. 'id' o 'documento')
$idUsuario = $_SESSION['id_usuario'] ?? null;

if (!$idUsuario) {
    echo json_encode(["status" => "error", "message" => "No hay una sesión activa."]);
    exit;
}

$correo = trim($_POST['correo'] ?? '');
$telefono = trim($_POST['telefono'] ?? '');
$direccion = trim($_POST['direccion'] ?? '');
$passNueva = $_POST['pass_nueva'] ?? '';

// NOTA: Verifica que los nombres de tabla ('asociados') y columnas coincidan con tu base de datos
if (!empty($passNueva)) {
    $passHash = password_hash($passNueva, PASSWORD_DEFAULT);
    $sql = "UPDATE asociados SET correo = ?, telefono = ?, direccion = ?, password = ? WHERE id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("ssssi", $correo, $telefono, $direccion, $passHash, $idUsuario);
} else {
    $sql = "UPDATE asociados SET correo = ?, telefono = ?, direccion = ? WHERE id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("sssi", $correo, $telefono, $direccion, $idUsuario);
}

if ($stmt->execute()) {
    echo json_encode(["status" => "success", "message" => "Perfil actualizado correctamente."]);
} else {
    echo json_encode(["status" => "error", "message" => "Error al actualizar en la base de datos."]);
}
?>