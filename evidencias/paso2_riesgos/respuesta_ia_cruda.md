# Análisis de riesgos de calidad — StockPascual

## 1. Identificación de riesgos

Se identifican los siguientes riesgos de calidad para el sistema StockPascual, considerando su utilización en el almacén de la Institución Universitaria Pascual Bravo.

| ID | Riesgo | Impacto de negocio | Probabilidad estimada | Módulo afectado | Ideas de prueba |
|---|---|---|---|---|---|
| R01 | El sistema permite realizar una salida de productos superior al stock disponible, generando existencias negativas. | Alto | Alta | Movimientos | Intentar retirar una cantidad superior al stock disponible. Verificar que el sistema rechace la operación y conserve las existencias. |
| R02 | Los movimientos de ajuste ADJUST no actualizan correctamente el inventario físico. | Alto | Alta | Movimientos | Registrar un ajuste con una cantidad diferente al stock actual y verificar que el resultado corresponda al conteo físico. |
| R03 | El dashboard presenta un valor total de inventario incorrecto. | Alto | Media | Dashboard | Comparar el valor mostrado con el cálculo manual de las cantidades multiplicadas por sus precios. |
| R04 | La exportación CSV no contiene todos los productos registrados. | Alto | Media | Exportación | Comparar la cantidad de productos del sistema con los registros exportados y revisar los campos del archivo. |
| R05 | Se permite registrar productos con SKU duplicados. | Alto | Media | Productos | Crear dos productos utilizando el mismo SKU y verificar si el sistema permite guardar ambos. |
| R06 | Los usuarios operadores pueden realizar operaciones administrativas sin autorización. | Alto | Media | Autenticación / Roles | Iniciar sesión como operador e intentar crear, editar o eliminar productos. |
| R07 | Los movimientos de inventario no actualizan correctamente las métricas del dashboard. | Alto | Media | Movimientos / Dashboard | Registrar entradas y salidas y verificar que las cantidades y métricas mostradas correspondan con los movimientos realizados. |
| R08 | Se pueden registrar precios o cantidades negativas. | Alto | Media | Productos | Intentar registrar productos con precios o stocks iniciales negativos y comprobar las validaciones. |
| R09 | Las alertas de stock bajo no identifican correctamente los productos que necesitan reposición. | Medio | Media | Alertas | Crear productos con diferentes niveles de stock y comprobar cuáles aparecen en las alertas. |
| R10 | La búsqueda de productos no funciona correctamente con diferentes combinaciones de mayúsculas y minúsculas. | Medio | Media | Productos | Buscar un mismo producto utilizando diferentes combinaciones de mayúsculas y minúsculas. |
| R11 | Los campos de texto permiten introducir contenido que puede ejecutar scripts maliciosos. | Alto | Media | Seguridad / Productos | Introducir código HTML o JavaScript en el nombre de un producto y verificar su comportamiento en la interfaz. |
| R12 | La eliminación de productos puede generar inconsistencias en los movimientos históricos. | Alto | Media | Productos / Movimientos | Eliminar un producto que tenga movimientos registrados y revisar la información relacionada. |

## 2. Priorización inicial

Los riesgos se ordenan considerando el impacto de negocio y la probabilidad estimada de ocurrencia.

La probabilidad es una estimación inicial y no representa una frecuencia comprobada de fallos.

## 3. Top 5 de riesgos identificados

### 1. Stock negativo por movimientos OUT
Impacto: Alto.  
Probabilidad: Alta.

Puede provocar diferencias entre las existencias físicas y las registradas en el sistema. En el almacén institucional esto puede ocasionar problemas al momento de entregar insumos a los laboratorios.

### 2. Ajustes incorrectos de inventario
Impacto: Alto.  
Probabilidad: Alta.

Los ajustes deben representar el resultado del conteo físico. Si el sistema no actualiza correctamente las cantidades, las diferencias entre el inventario real y el digital pueden mantenerse.

### 3. Valor incorrecto del inventario en el dashboard
Impacto: Alto.  
Probabilidad: Media.

El área administrativa necesita confiar en el valor total de los productos almacenados. Un cálculo incorrecto puede generar decisiones equivocadas sobre los recursos institucionales.

### 4. Exportación CSV incompleta
Impacto: Alto.  
Probabilidad: Media.

La exportación permite disponer de información para consultas y controles externos. Si faltan productos o datos, se puede perder confiabilidad en los reportes del almacén.

### 5. SKU duplicados
Impacto: Alto.  
Probabilidad: Media.

La identificación de productos es fundamental para mantener organizado el inventario. Permitir códigos duplicados puede generar confusiones al registrar movimientos y consultar productos.

## 4. Recomendación general

Para el piloto de StockPascual se recomienda comenzar con pruebas relacionadas con la integridad del inventario, especialmente las entradas, salidas y ajustes.

Posteriormente se deben validar los cálculos del dashboard, la exportación de información y las restricciones de acceso según el rol del usuario.

Estos riesgos representan los aspectos de mayor importancia para garantizar que el sistema pueda utilizarse de manera confiable en las operaciones diarias del almacén institucional.