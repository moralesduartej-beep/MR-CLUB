-- --------------------------------------------------------
-- Host:                         127.0.0.1
-- Versión del servidor:         8.4.3 - MySQL Community Server - GPL
-- SO del servidor:              Win64
-- HeidiSQL Versión:             12.8.0.6908
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;


-- Volcando estructura de base de datos para mr_club
DROP DATABASE IF EXISTS `mr_club`;
CREATE DATABASE IF NOT EXISTS `mr_club` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;
USE `mr_club`;

-- Volcando estructura para tabla mr_club.actividades
DROP TABLE IF EXISTS `actividades`;
CREATE TABLE IF NOT EXISTS `actividades` (
  `idActividad` int NOT NULL AUTO_INCREMENT,
  `nombreActividad` varchar(100) NOT NULL,
  `fechaEvento` date NOT NULL,
  `municipio` varchar(50) NOT NULL,
  `totalRecaudado` decimal(12,2) NOT NULL,
  PRIMARY KEY (`idActividad`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Volcando datos para la tabla mr_club.actividades: ~1 rows (aproximadamente)
DELETE FROM `actividades`;
INSERT INTO `actividades` (`idActividad`, `nombreActividad`, `fechaEvento`, `municipio`, `totalRecaudado`) VALUES
	(10, 'FUTBOL 8', '2026-11-12', 'bogota', 2000000.00),
	(11, 'futbol playa', '2026-11-04', 'Duitama', 3000000.00);

-- Volcando estructura para tabla mr_club.actividades_asociado
DROP TABLE IF EXISTS `actividades_asociado`;
CREATE TABLE IF NOT EXISTS `actividades_asociado` (
  `idParticipacion` int NOT NULL AUTO_INCREMENT,
  `idAsociado` int NOT NULL,
  `idActividad` int NOT NULL,
  PRIMARY KEY (`idParticipacion`),
  KEY `idAsociado` (`idAsociado`),
  KEY `idActividad` (`idActividad`),
  CONSTRAINT `actividades_asociado_ibfk_1` FOREIGN KEY (`idAsociado`) REFERENCES `asociados` (`idAsociado`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `actividades_asociado_ibfk_2` FOREIGN KEY (`idActividad`) REFERENCES `actividades` (`idActividad`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Volcando datos para la tabla mr_club.actividades_asociado: ~0 rows (aproximadamente)
DELETE FROM `actividades_asociado`;
INSERT INTO `actividades_asociado` (`idParticipacion`, `idAsociado`, `idActividad`) VALUES
	(1, 7, 10);

-- Volcando estructura para tabla mr_club.asociados
DROP TABLE IF EXISTS `asociados`;
CREATE TABLE IF NOT EXISTS `asociados` (
  `idAsociado` int NOT NULL AUTO_INCREMENT,
  `documento` bigint NOT NULL,
  `nombres` varchar(50) NOT NULL,
  `apellidos` varchar(50) NOT NULL,
  `fechaNacimiento` date NOT NULL,
  `genero` enum('FEMENINO','MASCULINO','OTRO') NOT NULL,
  `direccionResidencia` varchar(100) NOT NULL,
  `ciudad` varchar(50) NOT NULL,
  `telefono` varchar(20) NOT NULL,
  `email` varchar(100) NOT NULL,
  `rol` enum('asociados','admin') NOT NULL DEFAULT 'asociados',
  `contrasena` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `estado` enum('Activo','Inactivo') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL DEFAULT 'Activo',
  PRIMARY KEY (`idAsociado`),
  UNIQUE KEY `documento` (`documento`)
) ENGINE=InnoDB AUTO_INCREMENT=33 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Volcando datos para la tabla mr_club.asociados: ~7 rows (aproximadamente)
DELETE FROM `asociados`;
INSERT INTO `asociados` (`idAsociado`, `documento`, `nombres`, `apellidos`, `fechaNacimiento`, `genero`, `direccionResidencia`, `ciudad`, `telefono`, `email`, `rol`, `contrasena`, `estado`) VALUES
	(1, 1049624017, 'lorena', 'morales duarte', '2026-11-25', 'FEMENINO', 'calle10 n 60-50', 'Sogamoso', '3124212848', 'moralesduartej@cglv.edu.co', 'asociados', '$2y$10$aNtdz56.6rdYPJxnfKiMOOh8pD4IlODHZhByYOWDizsgdMEejdR.6', 'Inactivo'),
	(4, 1080490625, 'laura ', 'amesquita ', '2026-11-25', 'FEMENINO', 'calle 10 n 50-60', 'Duitama', '350980725', 'laura@gmail.com', 'asociados', '$2y$10$a9bSR9ZQsutdmqA6gKBqWucmpXmQpRHuOND7mRiX3tdloEDsTddeu', 'Activo'),
	(7, 1049624018, 'vanessa ', 'morales duarte', '1998-08-22', 'FEMENINO', 'calle 12 #12-11', 'Sogamoso', '3107083897', 'morales@cglv.edu.co', 'admin', '$2y$10$I4dve9dbhPBFe8hUN6l49O0PYQu7ExQ0s7gHTbGFPKyJyAHKX6IYO', 'Activo'),
	(18, 10608942, 'carolina ', 'meza', '2008-09-04', 'FEMENINO', 'calle 20 n 20-3', 'Duitama', '3107083897', 'carolina50@gmail.com', 'asociados', '$2y$10$Czx7Jv.EFu5eUzDFq5SCSO5DMyiBXlvWqnbvYCQea2b.6t4g59nSu', 'Activo'),
	(21, 105984010, 'carlos', 'Duarte', '1998-09-20', 'MASCULINO', 'calle 10 n 50-60', 'Duitama', '3124212848', 'carlos@gmail.com', 'asociados', '$2y$10$T5G04QAR36Pi33372IgSNedS8hdYPaqNZVn2g3op98A18QeNPzAd2', 'Activo'),
	(26, 105068410, 'brayan ', 'virguez', '2008-04-08', 'MASCULINO', 'carrera 20 n 10-16', 'Tunja', '320795410', 'brayan@gmail.com', 'asociados', '$2y$10$MxzIRW2ebhhg39CE/Lp.suCy1Ns8qrWD8dKLXr2aEP6b46NUcCTZW', 'Inactivo'),
	(31, 10628954, 'papito', 'perez', '2002-07-02', 'MASCULINO', 'calle 10 n 20-66', 'Duitama', '3124212848', 'pepito@cglv.edu.co', 'asociados', '$2y$10$En8CTFN7GiHMjHWU.VB0m.UQbE5OR.VkZG4hRg8b8oPWyV1h/JMOS', 'Activo');

-- Volcando estructura para tabla mr_club.pagos_cuotas
DROP TABLE IF EXISTS `pagos_cuotas`;
CREATE TABLE IF NOT EXISTS `pagos_cuotas` (
  `idPago` int NOT NULL AUTO_INCREMENT,
  `valorCuota` decimal(12,2) NOT NULL,
  `fechaPago` date NOT NULL,
  `idPrestamo` int NOT NULL,
  PRIMARY KEY (`idPago`),
  KEY `idPrestamo` (`idPrestamo`),
  CONSTRAINT `pagos_cuotas_ibfk_1` FOREIGN KEY (`idPrestamo`) REFERENCES `prestamos` (`idPrestamo`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Volcando datos para la tabla mr_club.pagos_cuotas: ~0 rows (aproximadamente)
DELETE FROM `pagos_cuotas`;

-- Volcando estructura para tabla mr_club.prestamos
DROP TABLE IF EXISTS `prestamos`;
CREATE TABLE IF NOT EXISTS `prestamos` (
  `idPrestamo` int NOT NULL AUTO_INCREMENT,
  `valorPrestamo` decimal(12,2) NOT NULL,
  `tasaInteres` decimal(5,2) NOT NULL,
  `numeroCuotas` int NOT NULL,
  `fechaPrestamo` date NOT NULL,
  `idAsociado` int NOT NULL,
  `estado` enum('Activo','Inactivo') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL DEFAULT 'Activo',
  PRIMARY KEY (`idPrestamo`),
  KEY `idAsociado` (`idAsociado`),
  CONSTRAINT `prestamos_ibfk_1` FOREIGN KEY (`idAsociado`) REFERENCES `asociados` (`idAsociado`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Volcando datos para la tabla mr_club.prestamos: ~3 rows (aproximadamente)
DELETE FROM `prestamos`;
INSERT INTO `prestamos` (`idPrestamo`, `valorPrestamo`, `tasaInteres`, `numeroCuotas`, `fechaPrestamo`, `idAsociado`, `estado`) VALUES
	(3, 2000000.00, 1.50, 20, '2026-11-25', 18, 'Activo'),
	(5, 2000000.00, 1.50, 20, '2026-11-26', 18, 'Inactivo'),
	(7, 5000000.00, 1.50, 20, '2026-11-27', 21, 'Activo');

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
