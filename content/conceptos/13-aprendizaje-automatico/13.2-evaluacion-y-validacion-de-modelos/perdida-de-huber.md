---
id: perdida-de-huber
titulo: Pérdida de Huber
titulo_en: Huber loss
alias:
  - regresión de Huber
  - pérdida robusta
  - pérdida L1 suave
modulo: 13
submodulo: '13.2'
orden: 21
nivel: basico
prerrequisitos:
  - metricas-de-regresion-mae-mse-rmse-r-cuadrada-mape
relaciones:
  - tipo: relacionado
    id: funcion-de-perdida-en-aprendizaje-automatico
etiquetas:
  - regresión robusta
  - atípicos
  - mínimos cuadrados reponderados
  - umbral delta
  - función de influencia
resumen: >
  Pérdida cuadrática para residuos pequeños y lineal para los grandes. Ajustar un modelo con ella da
  resultados parecidos a mínimos cuadrados cuando no hay atípicos y mucho más estables cuando los hay.
formula: 'L_\delta(r) = \begin{cases} \tfrac{1}{2} r^2 & |r| \le \delta \\ \delta\big(|r| - \tfrac{1}{2}\delta\big) & |r| > \delta \end{cases}, \qquad \psi_\delta(r) = \max(-\delta, \min(\delta, r))'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: regresion
    ajuste: huber
    valores:
      atipico: 35
      ruido: 2
      delta: 2
    casos:
      - nombre: 'Sensor con una lectura corrupta'
        descripcion: 'Una lectura 35 unidades arriba de lo normal casi no mueve la recta de Huber; la de mínimos cuadrados se inclina hacia ella.'
        valores: {atipico: 35, ruido: 2, delta: 2}
      - nombre: 'Umbral grande'
        descripcion: 'Con δ = 10 los residuos normales quedan en la zona cuadrática, pero la lectura corrupta sigue en la lineal: la pendiente apenas se mueve hacia la de mínimos cuadrados.'
        valores: {atipico: 35, ruido: 2, delta: 10}
      - nombre: 'Sin atípico'
        descripcion: 'Sin datos anómalos, Huber y mínimos cuadrados dan rectas prácticamente iguales.'
        valores: {atipico: 0, ruido: 2, delta: 2}
referencias:
  - clave: hastie-esl
  - clave: murphy
publicado: true
---

## Intuición

Un sensor de temperatura registra lecturas cada hora y, de vez en cuando, envía un valor corrupto, muy lejos de lo normal. Si se ajusta una recta por mínimos cuadrados, esa sola lectura pesa enormemente: su error al cuadrado domina la suma y la recta se inclina para acercarse a ella. Si se usa el error absoluto, la recta ignora el valor corrupto, pero la pérdida tiene un pico en cero que la hace incómoda de optimizar y menos eficiente con datos limpios.

La pérdida de Huber toma lo mejor de ambas. Para residuos pequeños, menores que un umbral $\delta$, es cuadrática, como en mínimos cuadrados, y aprovecha bien los datos normales. Para residuos grandes es lineal, como el error absoluto, así que un dato muy alejado aporta a la pérdida en proporción a su distancia y no a su cuadrado. La influencia de cada punto sobre el ajuste queda limitada: ningún dato puede tirar de la recta con más fuerza que $\delta$.

El umbral $\delta$ decide dónde termina "pequeño". Si es enorme, Huber es mínimos cuadrados; si es muy pequeño, se parece al error absoluto.

## Definición

:::definicion[Pérdida de Huber]
Para un residuo $r = y - \hat y$ y un umbral $\delta > 0$,
$$
L_\delta(r) = \begin{cases} \tfrac{1}{2} r^2 & |r| \le \delta \\ \delta\big(|r| - \tfrac{1}{2}\delta\big) & |r| > \delta. \end{cases}
$$
Su derivada es la función de influencia recortada $\psi_\delta(r) = \max(-\delta, \min(\delta, r))$.
:::

:::definicion[Regresión de Huber]
Los coeficientes se eligen minimizando $\sum_i L_\delta(y_i - \hat y_i)$. Un método estándar es el de mínimos cuadrados reponderados: se ajusta por mínimos cuadrados con pesos $w_i$, se recalculan los pesos con $w_i = 1$ si $|r_i| \le \delta$ y $w_i = \delta/|r_i|$ si no, y se repite hasta que los coeficientes no cambian.
:::

:::nota[Qué representa cada elemento]
- $r_i$ = cuánto se aleja la lectura $i$ de la recta.
- $\delta$ = a partir de qué distancia una lectura se trata como sospechosa.
- $w_i$ = cuánto pesa cada lectura en el ajuste; las lejanas pesan menos.
:::

:::nota[Qué hace cada parámetro]
- **$\delta$, umbral:** si aumenta, la pérdida es cuadrática para más residuos y la recta se acerca a la de mínimos cuadrados; si disminuye, se acerca a la del error absoluto.
- **$\Delta$, desplazamiento del atípico:** si crece, la recta de mínimos cuadrados se inclina cada vez más, mientras la de Huber casi no cambia.
- **$\sigma$, ruido:** fija la escala de los residuos normales; $\delta$ debe compararse con ella.
:::

:::nota[Qué significa cada símbolo]
- $r$: residuo; $\delta$: umbral; $L_\delta$: pérdida de Huber; $\psi_\delta$: su derivada.
- $y_i$: valor real; $\hat y_i$: predicción; $w_i$: peso de la observación $i$.
:::

## Cómo usar la visualización

Los puntos son lecturas del sensor, con la corrupta en naranja, y la recta es el ajuste elegido; los segmentos grises son los residuos. El selector cambia entre mínimos cuadrados y Huber, el control $\delta$ fija el umbral y el desplazamiento mueve la lectura corrupta. El panel da la pendiente estimada, que en el proceso real vale 3, y las métricas de error. El botón de reinicio regresa el punto atípico a su lugar y la reproducción lo lleva poco a poco hasta el desplazamiento elegido.

Alterna entre los dos ajustes con la lectura corrupta y compara la pendiente. Aumenta el desplazamiento y observa que la recta de Huber apenas reacciona. Sube $\delta$ a 10 y observa que la pendiente casi no cambia: Huber solo coincide con mínimos cuadrados cuando $\delta$ supera el residuo del atípico.

## Ejemplo

Con $\delta = 2$, tres residuos valen $0.5$, $-1$ y $6$.

1. Pérdidas de Huber: $\tfrac{1}{2}(0.5)^2 = 0.125$, $\tfrac{1}{2}(1)^2 = 0.5$ y $2(6 - 1) = 10$.
2. Con media pérdida cuadrática serían $0.125$, $0.5$ y $18$: el residuo grande cuesta casi el doble.
3. Influencias: $\psi(0.5) = 0.5$, $\psi(-1) = -1$ y $\psi(6) = 2$; el tercer punto tira del ajuste con fuerza 2, no 6.
4. Pesos de mínimos cuadrados reponderados: $w = 1$, $1$ y $2/6 \approx 0.333$.
5. En la siguiente iteración, el punto alejado cuenta un tercio, la recta se aleja de él y su residuo crece; al repetir, el ajuste converge a la solución de Huber.

:::figura[Mínimos cuadrados con la misma lectura corrupta: la recta se inclina hacia el punto naranja y la pendiente se aleja de 3.]{componente="MetricThreshold"}
```yaml
modo: regresion
ajuste: minimos-cuadrados
valores:
  atipico: 35
  ruido: 2
  delta: 2
```
:::

## Propiedades

- **Convexa y derivable:** a diferencia del error absoluto, tiene derivada continua en todas partes.
- **Influencia acotada:** ningún residuo aporta al gradiente más que $\delta$ en valor absoluto.
- **Casos límite:** cuando $\delta \to \infty$ es media pérdida cuadrática; cuando $\delta \to 0$, dividida entre $\delta$, tiende al error absoluto.
- **Eficiencia:** con errores normales pierde muy poca precisión frente a mínimos cuadrados si $\delta$ es del orden de una desviación y media del ruido.
- **Escala:** $\delta$ está en las unidades de los residuos; suele fijarse como un múltiplo de una estimación robusta de su dispersión.

:::figura[Umbral grande: con δ = 10 los residuos normales están en la zona cuadrática, pero el atípico sigue en la lineal y la recta de Huber queda mucho más cerca de la de δ = 2 que de la de mínimos cuadrados.]{componente="MetricThreshold"}
```yaml
modo: regresion
ajuste: huber
valores:
  atipico: 35
  ruido: 2
  delta: 10
```
:::

## Errores comunes

- **Elegir δ sin mirar la escala del ruido.** Un umbral menor que el ruido normal trata como atípicos a datos comunes.
- **Pensar que elimina los atípicos.** Los conserva con peso reducido; si un atípico es un error de captura, conviene corregirlo.
- **Esperar resistencia a cualquier contaminación.** Un atípico en la variable de entrada, lejos del resto, puede seguir influyendo mucho.
- **Comparar su pérdida con el MSE.** Están en escalas distintas; para comparar modelos se usa la misma métrica de evaluación.

:::figura[Sin atípico: con datos limpios, Huber y mínimos cuadrados dan rectas casi idénticas y métricas casi iguales.]{componente="MetricThreshold"}
```yaml
modo: regresion
ajuste: huber
valores:
  atipico: 0
  ruido: 2
  delta: 2
```
:::

## Conexiones

Es una de las formas de [[funcion-de-perdida-en-aprendizaje-automatico|función de pérdida]] de regresión, entre la cuadrática y la absoluta de las [[metricas-de-regresion-mae-mse-rmse-r-cuadrada-mape|métricas de regresión]]. Su ajuste es una [[minimizacion-del-riesgo-empirico]] que se resuelve con [[descenso-de-gradiente]] o con mínimos cuadrados reponderados. Con constantes, su minimizador queda entre la [[media-aritmetica]] y la [[mediana]].

## Formulario

:::formula[Pérdida de Huber]
$$
L_\delta(r) = \begin{cases} \tfrac{1}{2} r^2 & |r| \le \delta \\ \delta\big(|r| - \tfrac{1}{2}\delta\big) & |r| > \delta \end{cases}
$$

- $r$: residuo; $\delta$: umbral entre la zona cuadrática y la lineal.
:::

:::formula[Función de influencia]
$$
\psi_\delta(r) = \max(-\delta, \min(\delta, r))
$$

- Derivada de $L_\delta$: el residuo recortado a $[-\delta, \delta]$.
:::

:::formula[Pesos de mínimos cuadrados reponderados]
$$
w_i = \begin{cases} 1 & |r_i| \le \delta \\ \delta / |r_i| & |r_i| > \delta \end{cases}
$$

- $r_i$: residuo de la observación $i$ en la iteración actual.
:::
