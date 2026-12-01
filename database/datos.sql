-- Datos integrados del reto ETL (Países para viajar). Ejecutar con: psql -f database/datos.sql
DROP TABLE IF EXISTS datos_escenario, etl_log, escenarios, paises_base CASCADE;
CREATE TABLE escenarios(id TEXT PRIMARY KEY, nombre TEXT NOT NULL, descripcion TEXT, presupuesto_max NUMERIC NOT NULL, valoracion_min NUMERIC NOT NULL, actualizado TIMESTAMP DEFAULT now());
CREATE TABLE paises_base(pais TEXT PRIMARY KEY, region TEXT NOT NULL, costo_diario NUMERIC NOT NULL, valoracion NUMERIC NOT NULL);
-- Granularidad: una fila por país y escenario (sin dimensión temporal)
CREATE TABLE datos_escenario(escenario_id TEXT REFERENCES escenarios(id), pais TEXT, region TEXT, costo_diario NUMERIC, valoracion NUMERIC, PRIMARY KEY(escenario_id,pais));
CREATE TABLE etl_log(escenario_id TEXT PRIMARY KEY REFERENCES escenarios(id), filas_crudas INT, filas_limpias INT);
INSERT INTO escenarios(id,nombre,descripcion,presupuesto_max,valoracion_min) VALUES
('base','Escenario 1 · Base','Fuentes originales y regla inicial',80,4.3),
('cambio','Escenario 2 · Cambio que altera la decisión','Se modifican precios y valoraciones de 5 países',80,4.3),
('conservacion','Escenario 3 · Cambio que conserva la decisión','Un registro duplicado eliminado en la limpieza',80,4.3);
INSERT INTO paises_base VALUES
('Perú', 'Sudamérica', 55, 4.5),
('Colombia', 'Sudamérica', 50, 4.4),
('Ecuador', 'Sudamérica', 45, 4.3),
('Argentina', 'Sudamérica', 60, 4.2),
('Chile', 'Sudamérica', 75, 4.3),
('Brasil', 'Sudamérica', 65, 4.1),
('México', 'Norteamérica', 70, 4.4),
('Canadá', 'Norteamérica', 120, 4.5),
('Estados Unidos', 'Norteamérica', 150, 4.2),
('Costa Rica', 'Centroamérica', 85, 4.4),
('Panamá', 'Centroamérica', 80, 4.0),
('Guatemala', 'Centroamérica', 40, 3.9),
('España', 'Europa', 95, 4.6),
('Italia', 'Europa', 110, 4.7),
('Francia', 'Europa', 125, 4.5),
('Portugal', 'Europa', 80, 4.6),
('Alemania', 'Europa', 115, 4.4),
('Grecia', 'Europa', 90, 4.5),
('Suiza', 'Europa', 220, 4.7),
('Noruega', 'Europa', 200, 4.5),
('Turquía', 'Asia', 60, 4.2),
('Tailandia', 'Asia', 50, 4.4),
('Vietnam', 'Asia', 40, 4.3),
('Japón', 'Asia', 130, 4.8),
('India', 'Asia', 35, 3.9),
('Indonesia', 'Asia', 45, 4.1),
('Marruecos', 'África', 55, 4.2),
('Egipto', 'África', 50, 3.8),
('Sudáfrica', 'África', 70, 4.2),
('Australia', 'Oceanía', 160, 4.6);
INSERT INTO datos_escenario SELECT e, pais, region, costo_diario, valoracion FROM paises_base, (VALUES ('base'),('conservacion')) t(e);
INSERT INTO datos_escenario SELECT 'cambio', pais, region,
 CASE pais WHEN 'Portugal' THEN 90 WHEN 'Costa Rica' THEN 78 WHEN 'Chile' THEN 82 ELSE costo_diario END,
 CASE pais WHEN 'Argentina' THEN 4.4 WHEN 'Brasil' THEN 4.3 ELSE valoracion END FROM paises_base;
INSERT INTO etl_log VALUES ('base',30,30),('cambio',30,30),('conservacion',31,30);
