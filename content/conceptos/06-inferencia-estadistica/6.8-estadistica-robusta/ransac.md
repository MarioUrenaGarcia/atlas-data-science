---
id: ransac
titulo: RANSAC
titulo_en: RANSAC (random sample consensus)
alias:
  - consenso de muestras aleatorias
  - random sample consensus
modulo: 6
submodulo: '6.8'
orden: 8
nivel: intermedio
prerrequisitos:
  - regresion-robusta
etiquetas:
  - robustez
  - regresión
  - algoritmos aleatorizados
  - visión por computadora
resumen: >
  Ajusta un modelo con muchos datos basura probando modelos construidos con subconjuntos mínimos al
  azar y quedándose con el que reúne más datos dentro de un umbral; después lo reajusta con ellos.
formula: 'K = \frac{\log(1 - p)}{\log\big(1 - (1 - \varepsilon)^s\big)}'
visualizacion:
  componente: RobustnessLab
  parametros:
    modo: ransac
    atipicos: 0.4
    umbral: 2.5
    iteraciones: 25
referencias:
  - clave: hastie-esl
  - clave: murphy
publicado: true
---

## Intuición

Si el 40 % de los registros de consumo de gas son basura repartida por todos lados, ningún promedio ponderado arranca bien: la recta inicial ya está contaminada. RANSAC no promedia; adivina. Toma dos viviendas al azar, traza la recta que pasa por ellas y cuenta cuántas viviendas quedan cerca de esa recta, dentro de una banda. Si por suerte las dos elegidas eran buenas, la recta es casi la correcta y muchas viviendas caen en la banda; si alguna era basura, la recta apunta a cualquier lado y pocas la apoyan.

Repitiendo el sorteo suficientes veces, casi seguro alguna vez se eligen dos viviendas buenas. La recta con más apoyo, el mayor consenso, se reajusta al final por mínimos cuadrados usando solo las viviendas de su banda. El número de sorteos necesarios depende de la proporción de basura y del tamaño de la muestra mínima, no del número total de datos.

## Definición

:::definicion[RANSAC]
Dado un modelo que se determina con $s$ puntos (una recta: $s = 2$), un umbral $t$ y un número de iteraciones $K$:

1. Elegir al azar $s$ puntos y ajustar el modelo que pasa por ellos.
2. Contar el **consenso**: los puntos cuyo residuo es menor o igual que $t$.
3. Si el consenso supera al mejor hasta ahora, guardar el modelo.
4. Repetir $K$ veces y reajustar el mejor modelo con sus puntos de consenso.

Si la fracción de puntos basura es $\varepsilon$, la probabilidad de elegir al menos una vez una muestra sin basura es $1 - \big(1 - (1-\varepsilon)^s\big)^K$, y para alcanzar una probabilidad $p$ hacen falta
$$
K = \frac{\log(1 - p)}{\log\big(1 - (1 - \varepsilon)^s\big)}
$$
iteraciones.
:::

:::nota[Qué significa cada símbolo]
- $s$: tamaño de la muestra mínima; $t$: umbral del residuo para contar un punto en el consenso.
- $K$: número de iteraciones; $\varepsilon$: fracción de datos basura; $p$: probabilidad deseada de acertar.
- $(1 - \varepsilon)^s$: probabilidad de que una muestra mínima no tenga basura.
:::

## Cómo usar la visualización

En cada iteración se eligen dos viviendas (con anillo) y se dibuja la recta candidata con su banda; los puntos azules son los que quedan dentro. La recta azul gruesa es la mejor encontrada hasta el momento. Al terminar se reajusta con sus puntos de consenso. La línea roja punteada es mínimos cuadrados con todos los datos. Las lecturas dan la probabilidad de haber acertado al menos una vez y las iteraciones necesarias para 99 %.

Experimentos sugeridos:

1. Seguir varias iteraciones: las candidatas con una vivienda basura reúnen poco consenso.
2. Subir la basura a 70 %: hacen falta muchas más iteraciones para encontrar la recta.
3. Hacer el umbral muy grande: la banda acepta basura y el consenso deja de distinguir rectas buenas de malas.

## Ejemplo

Iteraciones para ajustar una recta ($s = 2$) con 99 % de confianza:

1. Con 40 % de basura: $(1 - 0.4)^2 = 0.36$; $K = \log(0.01)/\log(0.64) = -4.605/-0.446 = 10.3$, es decir, 11 iteraciones.
2. Con 70 % de basura: $0.3^2 = 0.09$; $K = -4.605/\log(0.91) = -4.605/-0.0943 = 48.8$, es decir, 49.
3. Para un plano en 3D ($s = 3$) con 40 % de basura: $0.6^3 = 0.216$; $K = -4.605/\log(0.784) = 18.9$, es decir, 19.

:::figura[Setenta por ciento de basura y 25 iteraciones: la probabilidad de haber elegido al menos un par bueno es menor y la mejor recta puede no ser la correcta.]{componente="RobustnessLab"}
```yaml
modo: ransac
atipicos: 0.7
umbral: 2.5
iteraciones: 25
```
:::

## Propiedades

- **Tolera más de 50 % de basura,** algo imposible para los estimadores equivariantes, siempre que los datos buenos formen un consenso claro.
- **Costo independiente de $n$** en número de iteraciones; cada iteración cuesta $O(n)$ para contar el consenso.
- **Depende del umbral:** $t$ debe reflejar el ruido de los datos buenos; se suele fijar en 2 o 3 veces su desviación.
- **Aleatorio:** dos corridas pueden dar resultados distintos; la semilla fija el resultado.
- **Uso típico:** visión por computadora (estimar transformaciones entre imágenes con correspondencias erróneas) y ajuste de formas geométricas.

:::figura[Umbral de 9 m³: la banda es tan ancha que admite muchos registros basura (el mejor consenso reúne 31 de 40 viviendas) y deja de distinguir con claridad las rectas buenas de las malas.]{componente="RobustnessLab"}
```yaml
modo: ransac
atipicos: 0.4
umbral: 9
iteraciones: 25
```
:::

## Errores comunes

- **No reajustar al final.** La recta que pasa por dos puntos es ruidosa; el reajuste con el consenso la mejora.
- **Elegir el umbral sin relación con el ruido.** Uno muy chico deja fuera datos buenos; uno muy grande acepta basura.
- **Usar pocas iteraciones con mucha basura.** La fórmula de $K$ indica cuántas hacen falta.

:::figura[Sin basura: casi cualquier par de viviendas da una recta con mucho consenso y RANSAC coincide con mínimos cuadrados.]{componente="RobustnessLab"}
```yaml
modo: ransac
atipicos: 0
umbral: 2.5
iteraciones: 10
```
:::

## Conexiones

Es una alternativa combinatoria a la [[regresion-robusta]] cuando la contaminación es muy alta; al final usa [[estimadores-de-minimos-cuadrados]] con los puntos de consenso.

## Formulario

:::formula[Iteraciones necesarias]
$$
K = \frac{\log(1 - p)}{\log\big(1 - (1 - \varepsilon)^s\big)}
$$

- $K$: iteraciones; $p$: probabilidad de elegir al menos una muestra limpia; $\varepsilon$: fracción de basura; $s$: tamaño de la muestra mínima.
:::

:::formula[Probabilidad de éxito con K iteraciones]
$$
P(\text{éxito}) = 1 - \big(1 - (1 - \varepsilon)^s\big)^K
$$

- $(1 - \varepsilon)^s$: probabilidad de que una muestra mínima sea limpia.
:::

:::formula[Consenso de un modelo]
$$
C(\boldsymbol{\beta}) = \#\{i : |y_i - \mathbf{x}_i^\top\boldsymbol{\beta}| \le t\}
$$

- $C$: número de puntos dentro de la banda; $\boldsymbol{\beta}$: coeficientes del modelo candidato; $t$: umbral.
:::
