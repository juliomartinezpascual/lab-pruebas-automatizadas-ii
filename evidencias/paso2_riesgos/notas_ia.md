# Análisis crítico de la respuesta generada por IA

## 1. Introducción

Después de revisar la respuesta generada por ChatGPT y compararla con los requisitos funcionales y no funcionales de StockPascual, se identificaron aspectos acertados, pero también algunas limitaciones que requieren intervención humana.

La IA permitió identificar posibles fallos relacionados con el inventario, los movimientos, los permisos de usuario y la información presentada en los reportes. Sin embargo, algunas probabilidades fueron asignadas sin suficiente justificación y ciertos riesgos quedaron planteados de manera general.

## 2. Aspectos que la IA identificó correctamente

La IA identificó riesgos importantes para el funcionamiento del almacén institucional:

- Posibilidad de generar existencias negativas mediante movimientos OUT.
- Errores al realizar ajustes de inventario ADJUST.
- Cálculos incorrectos del valor total del inventario.
- Exportación incompleta de productos mediante CSV.
- Duplicidad de SKU.
- Acceso a funciones administrativas por parte de usuarios operadores.

Estos riesgos tienen relación directa con las necesidades del almacén, debido a que afectan el control de existencias, la entrega de insumos y la confiabilidad de la información administrativa.

## 3. Observaciones críticas sobre la IA

### Observación 1. Probabilidades asignadas sin suficiente justificación

**Tipo:** Análisis demasiado genérico.

La IA asignó probabilidades altas y medias a los diferentes riesgos, pero no explicó qué información utilizó para determinar esas posibilidades. Los requisitos describen el comportamiento esperado del sistema, pero no proporcionan estadísticas sobre la frecuencia de los errores.

**Corrección del equipo:**

Se decidió conservar las probabilidades como estimaciones iniciales de riesgo y no como resultados comprobados. La prioridad debe revisarse posteriormente mediante la ejecución de pruebas y la observación del comportamiento real de la aplicación.

### Observación 2. El riesgo de ADJUST necesitaba mayor precisión

**Tipo:** Subestimación de un requisito funcional.

La IA identificó que los ajustes podían actualizar incorrectamente el inventario, pero no explicó suficientemente la diferencia entre sumar una cantidad y establecer el valor del conteo físico.

**Corrección del equipo:**

Según RF-04, ADJUST debe dejar el stock en el valor indicado por el conteo físico.

Por ejemplo, si un producto tiene 10 unidades registradas y el conteo físico indica 6, el stock final debe ser 6 y no 16.

### Observación 3. La validación del dashboard quedó demasiado general

**Tipo:** Análisis incompleto.

La IA recomendó comparar el valor del inventario con un cálculo manual, pero no especificó la fórmula que debía utilizarse para comprobar el resultado.

**Corrección del equipo:**

Según RF-06, el valor total del inventario debe corresponder a la sumatoria de stock multiplicado por precio (Σ stock × precio).

Se deben utilizar productos con cantidades y precios conocidos, calcular manualmente el valor esperado y compararlo con el resultado del dashboard.

### Observación 4. La IA no detalló suficientemente la integridad del CSV

**Tipo:** Subestimación de un requisito.

La IA mencionó que la exportación podía omitir productos, pero no especificó todos los campos que debían comprobarse.

**Corrección del equipo:**

RF-08 establece que el archivo CSV debe contener todos los productos y los siguientes campos:

- sku
- name
- category
- price
- stock
- minStock
- location

Por lo tanto, la validación debe comprobar tanto la cantidad de productos exportados como la integridad de las columnas.

### Observación 5. La IA planteó un riesgo de eliminación sin una regla suficientemente definida

**Tipo:** Supuesto no confirmado.

La IA indicó que eliminar productos podía generar inconsistencias en los movimientos históricos. Aunque es una situación importante para explorar, los requisitos no especifican qué debe suceder con los movimientos asociados después de eliminar un producto.

**Corrección del equipo:**

Se conserva como un riesgo candidato para exploración, pero no se debe afirmar que existe un error ni establecer un comportamiento esperado que no esté definido en los requisitos. Se requiere validar el comportamiento de la aplicación y aclarar la regla con el responsable funcional.

## 4. Resultado del refinamiento del equipo

Después de analizar las observaciones anteriores, se seleccionaron cinco riesgos prioritarios para el piloto institucional:

1. Salidas OUT que permitan generar stock negativo.
2. Ajustes ADJUST que no establezcan correctamente el inventario físico.
3. Errores en el cálculo del valor total del inventario.
4. Exportaciones CSV que omitan productos o información.
5. Productos con SKU duplicados.

La selección se realizó teniendo en cuenta las consecuencias que estos problemas podrían generar sobre la exactitud del inventario, la entrega de insumos a los laboratorios y la confiabilidad de la información institucional.

## 5. Conclusión

La IA fue una herramienta útil para identificar posibles riesgos y organizar ideas iniciales de prueba. Sin embargo, su respuesta no debe considerarse un resultado definitivo.

Fue necesario contrastar sus recomendaciones con los requisitos del sistema, concretar escenarios de prueba y cuestionar las probabilidades y los supuestos que no tenían suficiente justificación.

El ejercicio demuestra que la IA puede apoyar el trabajo de un analista QA, pero la priorización y validación de los riesgos requieren criterio humano y conocimiento del contexto del sistema.