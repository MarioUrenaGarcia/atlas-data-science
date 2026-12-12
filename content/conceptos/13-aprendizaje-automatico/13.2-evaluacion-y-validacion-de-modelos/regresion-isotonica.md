---
id: regresion-isotonica
titulo: Regresión isotónica
titulo_en: Isotonic regression
alias:
  - calibración isotónica
  - algoritmo de agrupamiento de violadores adyacentes
  - PAV
modulo: 13
submodulo: '13.2'
orden: 17
nivel: basico
prerrequisitos:
  - calibracion-y-diagrama-de-confiabilidad
relaciones:
  - tipo: contrasta
    id: escalamiento-de-platt
etiquetas:
  - función no decreciente
  - recalibración
  - escalones
  - no paramétrico
  - PAV
resumen: >
  Ajuste por mínimos cuadrados de una función escalonada no decreciente. Usada para calibrar, convierte
  puntuaciones en probabilidades sin suponer ninguna forma, solo que más puntuación no significa menos probabilidad.
formula: '\hat g = \arg\min_{g \text{ no decreciente}} \sum_{i=1}^{n} \big(y_i - g(s_i)\big)^2'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: calibracion
    modelo: sobreconfiado
    metodo: isotonica
    valores:
      n: 3000
      bins: 10
    casos:
      - nombre: 'Riesgo crediticio con muchos datos'
        descripcion: 'Con 3000 solicitudes, la escalera isotónica sigue la distorsión del modelo con detalle y el error de calibración queda muy bajo.'
        valores: {n: 3000, bins: 10}
      - nombre: 'Pocos datos'
        descripcion: 'Con 200 casos la escalera tiene pocos escalones grandes y sobreajusta: el error de calibración queda incluso por encima del modelo sin corregir.'
        valores: {n: 200, bins: 5}
      - nombre: 'Diagrama fino'
        descripcion: 'Con 20 intervalos se aprecian desvíos locales que el promedio oculta, aunque el error de calibración sigue bajo.'
        valores: {n: 3000, bins: 20}
referencias:
  - clave: hastie-esl
  - clave: murphy
publicado: true
---

## Intuición

Un banco tiene puntuaciones de riesgo que ordenan bien a los solicitantes, pero no son probabilidades. Sabe una sola cosa sobre la relación entre puntuación y probabilidad real de impago: no puede bajar, porque una puntuación mayor nunca debería significar menos riesgo. La regresión isotónica usa exactamente ese supuesto y ninguno más: busca la función no decreciente que mejor se ajusta a los resultados observados.

El resultado es una escalera. Se ordenan los casos por puntuación y se recorre la lista: mientras las frecuencias de impago suben, cada caso conserva su valor; cuando aparece una bajada, que violaría la monotonía, los casos implicados se agrupan y reciben el promedio de sus resultados. Repetir esa fusión hasta que no queden bajadas da la solución óptima, por un algoritmo llamado de agrupamiento de violadores adyacentes.

Frente al escalamiento de Platt, la regresión isotónica no supone que la distorsión tenga forma logística, así que corrige distorsiones de cualquier forma. El precio es que necesita más datos: con pocos casos, la escalera tiene pocos escalones grandes y puede sobreajustar.

## Definición

:::definicion[Regresión isotónica]
Dados pares $(s_i, y_i)$, la **regresión isotónica** es la función no decreciente $\hat g$ que minimiza el error cuadrático:
$$
\hat g = \arg\min_{g \text{ no decreciente}} \sum_{i=1}^{n} \big(y_i - g(s_i)\big)^2.
$$
La solución es constante a trozos, y en cada bloque vale el promedio de los $y_i$ del bloque.
:::

:::definicion[Agrupamiento de violadores adyacentes]
Se ordenan los casos por $s_i$ y se forma un bloque por caso. Mientras exista un bloque cuyo promedio sea mayor que el del bloque siguiente, ambos se fusionan en uno con el promedio ponderado. Al terminar, los promedios de los bloques forman la escalera $\hat g$.
:::

:::nota[Qué representa cada elemento]
- $s_i$ = la puntuación de riesgo del solicitante $i$.
- $y_i$ = 1 si no pagó, 0 si pagó.
- $\hat g(s)$ = la probabilidad calibrada de impago para una puntuación $s$.
:::

:::nota[Qué hace cada parámetro]
- **$n$, casos de calibración:** si aumenta, la escalera tiene más escalones pequeños y sigue mejor la distorsión real; si es pequeño, la escalera es tosca.
- **Modelo:** la técnica corrige tanto la sobreconfianza como la subconfianza.
- **$B$, intervalos del diagrama:** solo afectan cómo se ve la evaluación, no la corrección.
:::

:::nota[Qué significa cada símbolo]
- $s_i$: puntuación; $y_i$: resultado, 0 o 1; $n$: número de casos.
- $g$: función candidata; $\hat g$: solución isotónica; "no decreciente": $s \le s' \Rightarrow g(s) \le g(s')$.
:::

## Cómo usar la visualización

El diagrama de confiabilidad muestra el resultado de aplicar la corrección, ajustada con una mitad de los datos, a la otra mitad. La curva azul es la escalera isotónica: transforma la probabilidad original del eje horizontal en la calibrada. La fórmula indica cuántos escalones tiene. El panel compara el error de calibración con el modelo sin corregir. La vista abre con todos los casos de evaluación; con el botón de reinicio, la reproducción los agrega por lotes.

Observa la forma escalonada de la corrección. Reduce los casos a 200 y observa que la escalera se vuelve tosca. Compara con el escalamiento de Platt sobre el mismo modelo.

## Ejemplo

Seis solicitantes ordenados por puntuación tienen resultados $0, 0, 1, 0, 1, 1$.

1. Se recorren los resultados: $0 \le 0 \le 1$, pero después viene $0$: el tercero y el cuarto violan la monotonía.
2. Se fusionan en un bloque con promedio $(1 + 0)/2 = 0.5$. La sucesión de bloques queda $0, 0, 0.5, 1, 1$, que ya no decrece.
3. La escalera asigna $0$ a los dos primeros, $0.5$ al tercero y al cuarto y $1$ a los dos últimos.
4. Error cuadrático: los únicos casos que no se ajustan exactamente son el tercero y el cuarto, con $(1 - 0.5)^2 + (0 - 0.5)^2 = 0.5$.
5. Ninguna función no decreciente lo hace mejor: cualquier valor distinto de 0.5 en ese bloque aumenta el error de uno de los dos casos más de lo que reduce el del otro.

:::figura[Pocos datos: con 200 casos la escalera tiene pocos escalones grandes y la calibración resultante es más tosca que con miles.]{componente="MetricThreshold"}
```yaml
modo: calibracion
modelo: sobreconfiado
metodo: isotonica
valores:
  n: 200
  bins: 5
```
:::

## Propiedades

- **Monótona:** conserva el orden de los casos, salvo empates dentro de un mismo escalón.
- **No paramétrica:** no supone una forma para la curva, solo que no decrece.
- **Solución exacta en tiempo lineal:** después de ordenar, el algoritmo de violadores adyacentes la obtiene en un recorrido.
- **Valores extremos posibles:** puede asignar exactamente 0 o 1 a los extremos, lo que daña la pérdida logarítmica si aparece una excepción.
- **Puede crear empates:** casos con puntuaciones distintas quedan en el mismo escalón, lo que puede reducir ligeramente el AUC.

:::figura[Modelo subconfiado: la escalera isotónica separa las probabilidades hacia los extremos y corrige la distorsión opuesta a la sobreconfianza.]{componente="MetricThreshold"}
```yaml
modo: calibracion
modelo: subconfiado
metodo: isotonica
valores:
  n: 3000
  bins: 10
```
:::

## Errores comunes

- **Usarla con pocos datos.** Sobreajusta: con pocos casos por escalón, las probabilidades calibradas son ruidosas.
- **Ajustar y evaluar con los mismos datos.** En los datos de ajuste siempre parece perfecta.
- **Esperar una curva suave.** Es una escalera; si se necesita suavidad, conviene Platt u otras técnicas.
- **Confundir isotónica con lineal.** No es una recta: solo se exige que no baje.

:::figura[Comparación con Platt: el mismo modelo sobreconfiado corregido con la curva logística de dos parámetros, más suave pero menos flexible que la escalera.]{componente="MetricThreshold"}
```yaml
modo: calibracion
modelo: sobreconfiado
metodo: platt
valores:
  n: 3000
  bins: 10
```
:::

## Conexiones

Corrige la falta de [[calibracion-y-diagrama-de-confiabilidad|calibración]] sin suponer forma, en contraste con el [[escalamiento-de-platt]]. Es una [[minimizacion-del-riesgo-empirico]] con pérdida cuadrática sobre la familia de funciones no decrecientes, y cada escalón vale la [[media-aritmetica]] de los resultados de su bloque. Al ser no decreciente, apenas altera la [[curva-roc]].

## Formulario

:::formula[Problema isotónico]
$$
\hat g = \arg\min_{g \text{ no decreciente}} \sum_{i=1}^{n} \big(y_i - g(s_i)\big)^2
$$

- $s_i$: puntuación; $y_i$: resultado; $g$: función no decreciente candidata.
:::

:::formula[Valor de un bloque]
$$
\hat g(s_i) = \frac{1}{\lvert B \rvert}\sum_{j \in B} y_j \quad \text{para } i \in B
$$

- $B$: bloque de casos consecutivos fusionados; $\lvert B \rvert$: número de casos del bloque.
:::

:::formula[Fusión de violadores]
$$
\bar y_{B_k} > \bar y_{B_{k+1}} \;\Rightarrow\; B_k \cup B_{k+1}
$$

- $B_k$, $B_{k+1}$: bloques adyacentes; $\bar y$: promedio de los resultados de un bloque.
:::
