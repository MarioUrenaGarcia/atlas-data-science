---
id: prueba-de-durbin-watson
titulo: Prueba de Durbin-Watson
titulo_en: Durbin-Watson test
alias:
  - estadístico de Durbin-Watson
  - estadístico d
  - DW
modulo: 8
submodulo: '8.2'
orden: 22
nivel: intermedio
prerrequisitos:
  - autocorrelacion-de-los-residuos
etiquetas:
  - correlación serial
  - prueba de hipótesis
  - series de tiempo
  - diagnóstico
resumen: >
  Contrasta la autocorrelación de primer orden de los errores con d = Σ(eₜ - eₜ₋₁)² / Σeₜ², que vale cerca
  de 2 sin autocorrelación, cerca de 0 con autocorrelación positiva y cerca de 4 con negativa.
formula: 'd = \frac{\sum_{t=2}^{n}(e_t - e_{t-1})^2}{\sum_{t=1}^{n} e_t^2} \approx 2(1 - r_1)'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: durbin-watson
    nombres:
      x: día
      y: residuo (MWh)
    valores:
      rho: 0.6
      n: 80
    casos:
      - nombre: 'Positiva'
        descripcion: 'Con autocorrelación 0.6, d cae muy por debajo de 2.'
        valores: {rho: 0.6, n: 80}
      - nombre: 'Sin autocorrelación'
        descripcion: 'Con autocorrelación 0, d queda cerca de 2.'
        valores: {rho: 0, n: 80}
      - nombre: 'Negativa'
        descripcion: 'Con autocorrelación -0.6, d se acerca a 4.'
        valores: {rho: -0.6, n: 80}
referencias:
  - clave: shumway-stoffer
  - clave: brockwell-davis
publicado: true
---

## Intuición

Una empresa eléctrica ajusta el consumo diario con una tendencia y quiere saber si los errores de días consecutivos están relacionados. Si lo están positivamente, residuos vecinos se parecen y la diferencia entre ellos es chica. Si no lo están, la diferencia entre dos residuos consecutivos es tan grande como la de dos residuos cualesquiera. Si lo están negativamente, los residuos cambian de signo cada día y las diferencias son grandes.

El **estadístico de Durbin-Watson** compara el tamaño de esas diferencias consecutivas con el tamaño de los residuos. Sin autocorrelación, la suma de las diferencias al cuadrado es cerca del doble de la suma de los cuadrados, y el cociente vale cerca de 2. Con autocorrelación positiva se acerca a 0, y con negativa a 4.

Se lee en una escala de 0 a 4 con el 2 en medio, y es el diagnóstico de correlación serial más usado en regresión con datos en el tiempo.

## Definición

Con residuos $e_1, \dots, e_n$ de una regresión por mínimos cuadrados, en orden temporal, el estadístico de Durbin-Watson es

$$d = \frac{\sum_{t=2}^{n}(e_t - e_{t-1})^2}{\sum_{t=1}^{n} e_t^2},$$

donde $n$ es el número de periodos. Desarrollando el cuadrado, $d \approx 2(1 - r_1)$, con $r_1$ la autocorrelación de primer orden de los residuos; por eso $0 \le d \le 4$ en la práctica.

La prueba contrasta $H_0: \rho = 0$ contra $H_1: \rho > 0$, con $\rho$ la autocorrelación de los errores en el modelo $\varepsilon_t = \rho\,\varepsilon_{t-1} + u_t$. La distribución de $d$ bajo $H_0$ depende de la matriz de diseño, así que se tabulan dos cotas, $d_L$ y $d_U$, según $n$ y el número de predictores:

- si $d < d_L$, se rechaza $H_0$ (hay autocorrelación positiva);
- si $d > d_U$, no se rechaza;
- si $d_L \le d \le d_U$, la prueba no es concluyente.

Para autocorrelación negativa se usa $4 - d$ con las mismas cotas. La prueba supone que el modelo tiene ordenada y que no incluye la respuesta rezagada como predictor.

## Cómo usar la visualización

Arriba están los residuos de una tendencia del consumo diario, unidos en orden. Abajo, una escala de 0 a 4 marca el valor de $d$, con las zonas de autocorrelación positiva, ninguna y negativa. El panel da $d$, la aproximación $2(1 - r_1)$ y el número de rachas de un mismo signo. Los controles fijan la autocorrelación verdadera de los errores y el número de días. La reproducción, tras el botón de reinicio, agrega los días de uno en uno.

Mueve la autocorrelación de -0.9 a 0.95 y sigue el punto a lo largo de la escala. Compara $d$ con $2(1 - r_1)$ y observa que la aproximación mejora al aumentar los días.

## Ejemplo

Los residuos de seis días consecutivos son $2, 3, 1, -1, -3, -2$, en MWh.

1. Diferencias consecutivas: $1, -2, -2, -2, 1$; sus cuadrados suman $1 + 4 + 4 + 4 + 1 = 14$.
2. Suma de cuadrados de los residuos: $4 + 9 + 1 + 1 + 9 + 4 = 28$.
3. Estadístico: $d = 14/28 = 0.5$, muy por debajo de 2.
4. La autocorrelación de los residuos es $r_1 = 17/28 = 0.61$ y $2(1 - r_1) = 0.79$. Con tan pocos datos la aproximación es gruesa; la diferencia viene de los términos de los extremos, $e_1^2$ y $e_n^2$.
5. Con las cotas tabuladas para $n$ y el número de predictores, un valor tan bajo como 0.5 indica autocorrelación positiva; con solo seis días, la conclusión sigue siendo frágil.

:::figura[Sin autocorrelación: con ρ = 0, d = 1.97, cerca de 2, y la aproximación 2(1 - r₁) da 1.99.]{componente="RegressionPlayground"}
```yaml
modo: durbin-watson
nombres:
  x: día
  y: residuo (MWh)
valores:
  rho: 0
  n: 80
```
:::

## Propiedades

- **Rango:** $0 \le d \le 4$ en la práctica; $d = 2$ corresponde a $r_1 = 0$.
- **Relación con $r_1$:** $d \approx 2(1 - r_1)$, más exacta con muchos periodos.
- **Zona no concluyente:** como la distribución exacta depende de $\mathbf{X}$, las tablas dan cotas en lugar de un valor crítico único; con cálculo numérico se puede obtener el valor $p$ exacto.
- **Solo primer orden:** detecta correlación entre periodos consecutivos; patrones estacionales o de mayor orden requieren otras pruebas, como la de Breusch-Godfrey.

:::figura[Autocorrelación negativa: con ρ = -0.6, d = 3.23, cerca de 4; se contrasta con 4 - d = 0.77.]{componente="RegressionPlayground"}
```yaml
modo: durbin-watson
nombres:
  x: día
  y: residuo (MWh)
valores:
  rho: -0.6
  n: 80
```
:::

## Errores comunes

- **Usarla con la respuesta rezagada como predictor.** En ese caso $d$ está sesgado hacia 2 y la prueba pierde validez; se usa la $h$ de Durbin o Breusch-Godfrey.
- **Leer $d = 2$ como prueba de independencia.** Solo descarta correlación de primer orden.
- **Aplicarla a datos sin orden temporal.** El valor depende del orden de las filas; en datos transversales no tiene interpretación.
- **Olvidar la zona no concluyente.** Entre $d_L$ y $d_U$ la tabla no permite decidir.

:::figura[Pocos días: con ρ = 0.6 y solo 20 días, d = 0.84 todavía apunta a autocorrelación positiva, pero con n chico las cotas tabuladas están más separadas y la zona no concluyente es más ancha.]{componente="RegressionPlayground"}
```yaml
modo: durbin-watson
nombres:
  x: día
  y: residuo (MWh)
valores:
  rho: 0.6
  n: 20
```
:::

## Conexiones

La prueba contrasta la [[autocorrelacion-de-los-residuos]] de primer orden, y su rechazo indica que los errores estándar de la [[inferencia-sobre-los-coeficientes]] no son confiables. Es a la autocorrelación lo que la [[prueba-de-breusch-pagan]] es a la [[heterocedasticidad]].

## Formulario

:::formula[Estadístico de Durbin-Watson]
$$
d = \frac{\sum_{t=2}^{n}(e_t - e_{t-1})^2}{\sum_{t=1}^{n} e_t^2}
$$

- $e_t$: residuo del periodo $t$.
- $n$: número de periodos.
:::

:::formula[Aproximación por la autocorrelación]
$$
d \approx 2(1 - r_1)
$$

- $r_1$: autocorrelación de primer orden de los residuos.
:::

:::formula[Regla de decisión con cotas]
$$
d < d_L \Rightarrow \text{rechazar } H_0, \qquad d > d_U \Rightarrow \text{no rechazar}
$$

- $d_L, d_U$: cotas inferior y superior tabuladas según $n$ y el número de predictores.
- $H_0$: los errores no tienen autocorrelación de primer orden.
:::
