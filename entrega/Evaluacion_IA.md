# Evaluación crítica del uso de IA — Laboratorio Pruebas Automatizadas II + IA

Completar y guardar en `evidencias/paso6_evaluacion_ia/`. Al final, copiar la versión definitiva a `entrega/05_evaluacion_ia.md`.

## 1. Prompts clave utilizados

Pegar 2 o 3 prompts usados, o indicar qué archivos de `/prompts` se adaptaron:

1. **Riesgos priorizados (resultado: tabla de 12 riesgos de Gemini).** "Contexto del sistema bajo prueba (MVP web StockPascual de la Institución Universitaria Pascual Bravo): login con roles admin y operador; CRUD de productos (SKU, nombre, categoría, precio, stock, stock mínimo, ubicación); movimientos IN, OUT y ADJUST; dashboard con total de productos, stock bajo, agotados, valor de inventario y cantidad de movimientos; alertas de stock bajo; exportación CSV. Historia de negocio: el almacén institucional sufrió diferencias entre stock físico y Excel; necesitan confiar en el stock para entregar insumos a laboratorios y en el valor de inventario para decisiones administrativas. Top 5 de riesgos priorizados por impacto y probabilidad, con sentido para el almacén del Pascual Bravo."
2. **Casos de prueba.** "Eliminar casos vagos del tipo 'que el botón se vea bien'. Poner datos concretos: SKU, precios en COP, cantidades. Cumplir cobertura mínima: ≥ 15 funcionales, ≥ 5 negativos o de validación, ≥ 3 de seguridad o roles, ≥ 2 de integridad entre movimiento, stock y dashboard, ≥ 1 E2E de negocio (ingreso, salida, alerta y export)."
3. **Exploración por sesión.** "Actúa como coach de pruebas exploratorias por sesión. Sistema: StockPascual, roles admin y operador. Diseña 3 misiones de 25 minutos: A) integridad de stock, B) credibilidad del dashboard y del CSV, C) abuso de permisos y seguridad básica de UI. Para cada una: objetivo, áreas a atacar, ideas de datos o ataques, cómo saber si falló, riesgos de quedarse explorando sin foco y plantilla de notas. No asumas bugs específicos; ayuda a descubrirlos."

## 2. Qué acertó la IA

- Anticipó tres riesgos que luego se reprodujeron en la aplicación: stock negativo por salidas (#1), doble registro por latencia de red (#9) y SKU duplicado por variaciones de formato (#8). La probabilidad "Alta" del #1 se confirmó: el stock negativo ocurrió en las repeticiones de la sesión.
- Sus ideas de prueba eran concretas y ejecutables: dos OUT simultáneos desde dos sesiones y doble clic con Slow 3G. Esas pruebas revelaron los bugs BUG-03 y BUG-05.
- Entregó cada riesgo con categoría, módulo afectado, impacto, probabilidad e ideas de prueba, en un formato que se pudo usar directamente para priorizar. También acertó en un detalle real del CSV: Excel convierte `0045` en `45`.

## 3. Qué alucinó o inventó sin evidencia

- Reglas de negocio que el enunciado no da: que el operador no puede borrar productos, editar precios ni hacer ADJUST (#4), y que debe existir eliminación lógica (soft-delete) (#5). El enunciado solo dice que existen los roles admin y operador.
- Supuestos técnicos y de contexto sin respaldo: una API con respuestas HTTP 401 y 403, idempotencia en el backend y auditoría "en BD" (#2, #4, #9, #12); pruebas con precios en "centavos" (#3), cuando en pesos colombianos casi no se usan; y que el error de ADJUST "replica el problema histórico del Excel" (#2), algo que la historia de negocio no dice.
- Calificaciones sin criterio y textos genéricos: las etiquetas de impacto y probabilidad no se justifican, y algunas ideas quedan vagas, como "caracteres especiales" (#11) o "según regla definida" (#10), sin decir cuáles ni qué regla.

## 4. Riesgos o bugs que la IA no vio y el equipo sí encontró

- BUG-02: el campo de cantidad de ADJUST no permite ingresar datos, así que no se puede registrar un ajuste físico. Gemini anticipó errores de cálculo en ADJUST (#2), no que la función quedara inutilizable.
- BUG-04: al pulsar F5 después de un movimiento, aparece la pantalla de login y el sistema vuelve a entrar sin pedir credenciales. Gemini solo planteó la expiración silenciosa de la sesión (#12).
- Cantidades decimales: IN 2.5 se rechaza porque "el valor debe ser entero". La tabla no consideró las unidades de medida de los reactivos (mL, g), que pueden requerir decimales; queda como pregunta para el spec.

## 5. Falsos positivos: la IA dijo "bug" y no lo era

- Ninguno confirmado: los tres riesgos de Gemini que se ejecutaron (#1, #8 y #9) resultaron ser bugs reales.
- Los otros 9 riesgos (#2 a #7 y #10 a #12) no se ejecutaron o no se pudieron ejecutar, así que no se cuentan como bugs ni como falsos positivos. El #1 queda por vigilar: Gemini lo describió como condición de carrera, pero BUG-01 (una salida sobre stock 0 se acepta sin concurrencia) sugiere que la causa podría ser una validación ausente. Falta verificarlo.

## 6. Momento de mayor valor frente a mayor pérdida de tiempo

| | Descripción |
|--|-------------|
| Mayor valor | La tabla de 12 riesgos con ideas de prueba concretas: dio puntos de partida para la sesión exploratoria en una sola pasada, y tres de esas ideas (salidas simultáneas, doble clic con red lenta y SKU parecido) revelaron bugs reales. |
| Mayor pérdida de tiempo | Separar lo inventado de lo real: las reglas de permisos, el soft-delete y los códigos HTTP asumidos hubo que contrastarlos con el enunciado antes de usarlos, y el set de casos de prueba exigió reescribir datos vagos o inconsistentes (un SKU "de 30" con 29 caracteres, el stock 0 contado de dos formas en los KPIs) y pruebas que dependían unas de otras. |

## 7. Reflexión, 10 a 15 líneas

¿Contratar un proceso de QA 100% reemplazado por IA en la Institución Universitaria Pascual Bravo? Argumentar con ejemplos de este laboratorio.

No contrataría un proceso de QA reemplazado al 100 % por IA en la Institución Universitaria Pascual Bravo, pero sí un QA humano que trabaje con IA.

La IA aporta velocidad. Gemini entregó en minutos 12 riesgos con ideas de prueba, y tres de ellas (salidas simultáneas, doble clic con red lenta y SKU parecido) terminaron revelando bugs reales. Pero también asumió reglas que el enunciado no daba, como qué puede hacer el operador, y los casos de prueba traían datos inconsistentes, como un SKU "de 30 caracteres" que tenía 29. Un revisor humano tuvo que detectarlo, porque el error suena igual de convincente que el acierto.

Además, la IA no vio dos hallazgos de la sesión exploratoria: el campo de ADJUST que no deja ingresar la cantidad y el login que reaparece tras F5 y entra sin pedir credenciales. Los encontró una persona que ejecutó la aplicación, observó y juzgó qué era un error y qué una regla sin definir.

En un almacén que entrega insumos a laboratorios y cuyo valor de inventario guía decisiones administrativas, alguien debe responder por liberar el sistema, y esa responsabilidad no se puede delegar a un modelo. Por eso la IA debe redactar borradores y automatizar lo repetitivo, y el QA humano debe confirmar cada hallazgo en la aplicación antes de darlo por válido.
