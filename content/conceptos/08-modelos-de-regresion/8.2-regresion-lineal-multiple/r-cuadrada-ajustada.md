---
id: r-cuadrada-ajustada
titulo: R cuadrada ajustada
titulo_en: Adjusted R squared
alias:
  - R² ajustada
  - coeficiente de determinación ajustado
modulo: 8
submodulo: '8.2'
orden: 6
nivel: intermedio
prerrequisitos:
  - regresion-lineal-multiple-en-forma-matricial
  - coeficiente-de-determinacion-r-cuadrada
relaciones:
  - tipo: contrasta
    id: coeficiente-de-determinacion-r-cuadrada
etiquetas:
  - bondad de ajuste
  - grados de libertad
  - selección de modelos
  - sobreajuste
  - regresión múltiple
resumen: >
  Versión de la R cuadrada que descuenta los grados de libertad usados por los coeficientes. Puede bajar al
  agregar variables que no aportan, a diferencia de la R cuadrada, que nunca baja.
formula: 'R^2_{\text{aj}} = 1 - \frac{\text{SSE}/(n - p)}{\text{SST}/(n - 1)} = 1 - (1 - R^2)\,\frac{n - 1}{n - p}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: r2-ajustada
    semilla: 4
    valores:
      n: 30
      efecto: 0.8
      extra: 10
    casos:
      - nombre: 'Treinta tiendas'
        descripcion: 'Con 30 tiendas y 10 variables de ruido, la R cuadrada sube de 0.425 a 0.522 y la ajustada baja de 0.404 a 0.230.'
        valores: {n: 30, efecto: 0.8, extra: 10}
      - nombre: 'Muchas tiendas'
        descripcion: 'Con 200 tiendas, las diez variables de ruido mueven poco las dos medidas: la penalización casi no hace falta.'
        valores: {n: 200, efecto: 0.8, extra: 10}
      - nombre: 'Ningún predictor real'
        descripcion: 'Si ni siquiera el primer predictor tiene efecto, la R cuadrada sube por puro azar y la ajustada se vuelve negativa.'
        valores: {n: 30, efecto: 0, extra: 10}
referencias:
  - clave: james-isl
    capitulo: '6.1'
  - clave: hastie-esl
publicado: true
---

## Intuición

Una cadena de tiendas modela sus ventas con la afluencia de clientes, una variable que sí importa. Un analista entusiasta agrega diez variables más: la fase de la luna, el número de letras del nombre del gerente, la temperatura en otra ciudad. La R cuadrada sube con cada una, aunque ninguna tenga relación con las ventas. ¿Por qué?

Cada coeficiente nuevo es una perilla más para acercar el ajuste a los datos. Por azar, cualquier variable tiene alguna correlación con los residuos de esta muestra, y mínimos cuadrados la aprovecha. Con suficientes perillas se puede ajustar casi cualquier cosa, incluido el ruido.

La **R cuadrada ajustada** cobra por cada perilla. En lugar de comparar sumas de cuadrados, compara varianzas estimadas, que dividen cada suma entre sus grados de libertad. Una variable nueva cuesta un grado de libertad del error; si la suma residual no baja lo suficiente para compensar, la R cuadrada ajustada baja. Así distingue, de forma aproximada, entre mejorar el modelo y solo ajustar el ruido.

## Definición

:::definicion[R cuadrada ajustada]
Para un modelo con $p$ coeficientes, incluida la ordenada, ajustado a $n$ observaciones,
$$
R^2_{\text{aj}} = 1 - \frac{\text{SSE}/(n - p)}{\text{SST}/(n - 1)} = 1 - (1 - R^2)\,\frac{n - 1}{n - p}.
$$
:::

donde SSE es la suma de cuadrados residual, SST la total, $R^2 = 1 - \text{SSE}/\text{SST}$ la R cuadrada, $n - p$ los grados de libertad del error y $n - 1$ los del total.

$\text{SSE}/(n - p)$ estima sin sesgo la varianza del error y $\text{SST}/(n - 1)$ la varianza de la respuesta, de modo que $R^2_{\text{aj}}$ estima la fracción de varianza explicada en la población. Requiere $n > p$.

## Cómo usar la visualización

La gráfica sigue las dos medidas según el número de predictores: el primero es real y los demás son ruido puro, independiente de las ventas. Tras el botón de reinicio, cada paso de la reproducción agrega un predictor de ruido. La curva naranja es la R cuadrada y la azul la ajustada. La fórmula muestra la cuenta con los grados de libertad del modelo actual.

Reproduce y observa que la naranja nunca baja. Compara con 200 tiendas. Carga el caso sin predictor real y observa la ajustada por debajo de cero.

## Ejemplo

Treinta tiendas. Con solo la afluencia, $p = 2$ y $R^2 = 0.425$.

1. $R^2_{\text{aj}} = 1 - (1 - 0.425)\cdot 29/28 = 1 - 0.575 \cdot 1.036 \approx 0.404$.
2. Con diez variables de ruido más, $p = 12$ y $R^2 = 0.522$: subió casi 0.1 sin información real.
3. $R^2_{\text{aj}} = 1 - (1 - 0.522)\cdot 29/18 = 1 - 0.478 \cdot 1.611 \approx 0.230$: bajó.
4. Con 20 tiendas y 15 variables de ruido, $p = 17$ y solo 3 grados de libertad: la R cuadrada sube a 0.632 y la ajustada se desploma a $-1.33$.
5. Una R cuadrada ajustada negativa indica que el modelo predice peor, en varianza estimada, que la media sola.

:::figura[Pocas tiendas y muchas variables: con 20 tiendas y 15 variables de ruido, la R cuadrada sube de 0.331 a 0.632 y la ajustada cae de 0.294 a -1.33.]{componente="RegressionPlayground"}
```yaml
modo: r2-ajustada
semilla: 6
valores:
  n: 20
  efecto: 0.8
  extra: 15
```
:::

## Propiedades

- **Nunca mayor que $R^2$:** $R^2_{\text{aj}} \le R^2$, con igualdad solo si $p = 1$ o $R^2 = 1$.
- **Puede ser negativa:** cuando $R^2 < (p - 1)/(n - 1)$.
- **Sube con una variable si y solo si** su estadístico $t$ en el modelo grande cumple $|t| > 1$.
- **Penalización suave:** con $n$ grande comparado con $p$, $R^2_{\text{aj}} \approx R^2$.
- **Criterio de selección:** maximizarla equivale a minimizar $s^2 = \text{SSE}/(n - p)$, un criterio más permisivo que AIC o BIC.

:::figura[Muchas tiendas: con 200, diez variables de ruido mueven la R cuadrada de 0.358 a 0.369 y la ajustada de 0.355 a 0.332; la penalización casi no hace falta.]{componente="RegressionPlayground"}
```yaml
modo: r2-ajustada
semilla: 9
valores:
  n: 200
  efecto: 0.8
  extra: 10
```
:::

## Errores comunes

- **Leerla como proporción explicada en la muestra.** Esa es la R cuadrada; la ajustada es una estimación corregida para la población.
- **Usarla como prueba de significancia.** Que suba no prueba que la variable sea real; el umbral $|t| > 1$ es mucho más laxo que una prueba al 5 %.
- **Comparar modelos con respuestas distintas.** Como la R cuadrada, solo compara modelos de la misma variable respuesta.
- **Fiarse de ella con muchos predictores y pocos datos.** Sigue siendo optimista cuando las variables se eligieron mirando los datos.

:::figura[Sin predictor real: si ni la afluencia tiene efecto, la R cuadrada sube de 0.056 a 0.216 solo con ruido y la ajustada baja de 0.023 a -0.264.]{componente="RegressionPlayground"}
```yaml
modo: r2-ajustada
semilla: 4
valores:
  n: 30
  efecto: 0
  extra: 10
```
:::

## Conexiones

Corrige el [[coeficiente-de-determinacion-r-cuadrada]] por los grados de libertad que consume la [[regresion-lineal-multiple-en-forma-matricial]].

## Formulario

:::formula[R cuadrada ajustada]
$$
R^2_{\text{aj}} = 1 - \frac{\text{SSE}/(n - p)}{\text{SST}/(n - 1)}
$$

- SSE: suma residual; SST: suma total; $n$: observaciones; $p$: coeficientes, incluida la ordenada.
:::

:::formula[En términos de la R cuadrada]
$$
R^2_{\text{aj}} = 1 - (1 - R^2)\,\frac{n - 1}{n - p}
$$

- $R^2$: coeficiente de determinación del mismo modelo.
:::

:::formula[Condición para que suba]
$$
R^2_{\text{aj}} \text{ sube al agregar } x_j \iff |t_j| > 1
$$

- $t_j$: estadístico t del coeficiente de $x_j$ en el modelo ampliado.
:::
