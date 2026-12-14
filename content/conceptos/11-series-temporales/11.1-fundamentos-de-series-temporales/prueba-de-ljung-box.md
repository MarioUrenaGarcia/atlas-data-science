---
id: prueba-de-ljung-box
titulo: Prueba de Ljung-Box
titulo_en: Ljung-Box test
alias:
  - prueba portmanteau
  - estadístico Q de Ljung-Box
modulo: 11
submodulo: '11.1'
orden: 17
nivel: intermedio
prerrequisitos:
  - correlograma
  - distribucion-chi-cuadrada
etiquetas:
  - pruebas de hipótesis
  - autocorrelación
  - diagnóstico de residuos
  - ruido blanco
resumen: >
  La prueba de Ljung-Box evalúa conjuntamente si las primeras h autocorrelaciones de una serie son cero. Se usa sobre
  todo para comprobar que los residuos de un modelo se comportan como ruido blanco.
formula: 'Q = n(n + 2)\sum_{k=1}^{h} \frac{r_k^2}{n - k}'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: portmanteau
    n: 200
referencias:
  - clave: shumway-stoffer
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Mirar el correlograma barra por barra tiene un problema: con 20 barras, alguna saldrá de la banda por azar, y varias barras pequeñas del mismo signo pueden pasar desapercibidas aunque juntas indiquen dependencia. La **prueba de Ljung-Box** junta todas las barras en un solo número: suma los cuadrados de las primeras $h$ autocorrelaciones, con un ajuste por el tamaño de muestra, y compara la suma con lo que se esperaría si la serie fuera ruido blanco.

Su uso más común es al final de un ajuste. Si un modelo captó toda la estructura de la serie, sus residuos deberían ser ruido blanco y el estadístico debería ser pequeño. Un valor p chico dice que todavía queda autocorrelación por explicar y que el modelo puede mejorarse.

## Definición

:::definicion[Prueba de Ljung-Box]
Para contrastar $H_0: \rho(1) = \cdots = \rho(h) = 0$, el estadístico es

$$
Q = n(n + 2)\sum_{k=1}^{h} \frac{r_k^2}{n - k}.
$$

Bajo $H_0$, $Q$ sigue aproximadamente una distribución $\chi^2_{h}$. Si se aplica a los residuos de un ARMA(p, q), los grados de libertad son $h - p - q$. Se rechaza $H_0$ cuando $Q$ supera el cuantil $1 - \alpha$ de la chi cuadrada.
:::

:::nota[Qué significa cada símbolo]
- $n$: longitud de la serie; $h$: número de rezagos que se prueban.
- $r_k$: autocorrelación muestral en el rezago $k$.
- $\rho(k)$: autocorrelación teórica.
- $\chi^2_h$: distribución chi cuadrada con $h$ grados de libertad.
- $p$, $q$: órdenes del modelo cuyos residuos se prueban; $\alpha$: nivel de significancia.
:::

## Cómo usar la visualización

La serie elegida se muestra con su correlograma; al reproducir, cada barra aporta su término a $Q$, que crece en una barra horizontal junto al valor crítico de la ji cuadrada al 5 %, y el encabezado escribe el término con sus números. Las lecturas dan $Q$, el valor crítico, el valor p y la decisión al terminar. Los controles eligen el estadístico, la serie (ruido blanco o un AR(1)), el coeficiente del AR(1), el número de datos y los rezagos $h$.

Experimentos sugeridos: probar ruido blanco con $h = 10$ y observar un valor p grande; probar un AR(1) con coeficiente 0.3 y ver cómo varias barras pequeñas juntas producen un valor p pequeño.

## Ejemplo

Los residuos de un modelo, con $n = 100$, tienen $r_1 = 0.15$, $r_2 = -0.10$ y $r_3 = 0.12$; se prueba con $h = 3$.

1. Términos: $0.0225/99 = 0.000227$, $0.01/98 = 0.000102$ y $0.0144/97 = 0.000148$.
2. Suma: $0.000477$; $Q = 100 \times 102 \times 0.000477 = 4.87$.
3. El cuantil 0.95 de $\chi^2_3$ es 7.81. Como $4.87 < 7.81$, no se rechaza que los residuos sean ruido blanco.

:::figura[Los residuos del ejemplo, con n = 100 y autocorrelaciones 0.15, -0.10 y 0.12: los tres términos suman Q = 4.87, por debajo del valor crítico 7.81.]{componente="TimeSeriesDecomposer"}
```yaml
modo: portmanteau
variante: ljung-box
n: 100
autocorrelaciones: [0.15, -0.10, 0.12]
```
:::

## Propiedades

- **Mejor aproximación que Box-Pierce.** Los pesos $(n + 2)/(n - k)$ corrigen el sesgo de las autocorrelaciones muestrales en muestras pequeñas.
- **Elección de $h$.** Con $h$ pequeño se pierde dependencia lejana; con $h$ grande la prueba pierde potencia. Una regla usual es $h = 10$ en series no estacionales y $h = 2m$ en estacionales.
- **Solo dependencia lineal.** No detecta dependencia en los cuadrados, como la de los modelos ARCH.

:::figura[Un AR(1) con φ = 0.3 y 100 datos, probado con h = 10: varias barras pequeñas suman un estadístico mayor que el valor crítico 18.31.]{componente="TimeSeriesDecomposer"}
```yaml
modo: portmanteau
serie: ar1
phi: 0.3
n: 100
h: 10
```
:::

## Errores comunes

- **No restar los parámetros estimados.** Con residuos de un ARMA, usar $h$ grados de libertad hace la prueba demasiado permisiva.
- **Leer un valor p grande como prueba de ruido blanco.** Solo indica que no hay evidencia de autocorrelación lineal en esos rezagos.
- **Elegir $h$ después de ver los resultados.** Se fija antes de probar.

:::figura[Ruido blanco de 100 datos con h = 10: el estadístico queda por debajo del valor crítico, lo que solo dice que no hay evidencia de autocorrelación lineal.]{componente="TimeSeriesDecomposer"}
```yaml
modo: portmanteau
serie: ruido
n: 100
h: 10
```
:::

## Conexiones

Resume en un estadístico el [[correlograma]] y compara con la [[distribucion-chi-cuadrada]]. Es una mejora de la [[prueba-de-box-pierce]] y forma parte del [[diagnostico-de-residuos-en-series-temporales]].

## Formulario

:::formula[Estadístico de Ljung-Box]
$$
Q = n(n + 2)\sum_{k=1}^{h} \frac{r_k^2}{n - k} \ \sim\ \chi^2_{h - p - q}
$$

- $n$: longitud; $h$: rezagos; $r_k$: autocorrelaciones muestrales.
- $p$, $q$: órdenes del modelo, cero si se prueba la serie original.
:::
