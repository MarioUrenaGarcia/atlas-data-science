---
id: prueba-de-box-pierce
titulo: Prueba de Box-Pierce
titulo_en: Box-Pierce test
alias:
  - estadístico Q de Box-Pierce
  - prueba portmanteau de Box-Pierce
modulo: 11
submodulo: '11.1'
orden: 18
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
  La prueba de Box-Pierce suma n veces los cuadrados de las primeras h autocorrelaciones y la compara con una chi cuadrada.
  Es la versión original de la prueba portmanteau, más simple y menos precisa en muestras pequeñas que Ljung-Box.
formula: 'Q_{BP} = n\sum_{k=1}^{h} r_k^2'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: portmanteau
    variante: box-pierce
referencias:
  - clave: shumway-stoffer
  - clave: brockwell-davis
publicado: true
---

## Intuición

Si una serie es ruido blanco, cada autocorrelación muestral es aproximadamente normal con media cero y varianza $1/n$. Multiplicada por $\sqrt{n}$, se vuelve aproximadamente normal estándar, y la suma de los cuadrados de $h$ de esas cantidades independientes se comporta como una chi cuadrada con $h$ grados de libertad. Esa es la idea de Box y Pierce: un solo número que crece cuando las autocorrelaciones, en conjunto, son más grandes de lo que el azar explica.

La aproximación es buena con muchas observaciones, pero en muestras de unas decenas de datos el estadístico tiende a quedarse corto: las autocorrelaciones muestrales de los rezagos lejanos tienen menos varianza de la que supone la fórmula. Ljung y Box corrigieron eso dando más peso a esos rezagos. Hoy se prefiere su versión, pero Box-Pierce sigue siendo útil para entender de dónde sale la prueba.

## Definición

:::definicion[Prueba de Box-Pierce]
Para contrastar $H_0: \rho(1) = \cdots = \rho(h) = 0$, el estadístico es

$$
Q_{BP} = n\sum_{k=1}^{h} r_k^2,
$$

que bajo $H_0$ sigue aproximadamente una $\chi^2_{h}$, o una $\chi^2_{h - p - q}$ si se aplica a los residuos de un ARMA(p, q).
:::

:::nota[Qué significa cada símbolo]
- $n$: longitud de la serie; $h$: rezagos probados.
- $r_k$: autocorrelación muestral en el rezago $k$; $\rho(k)$: la teórica.
- $\chi^2_h$: chi cuadrada con $h$ grados de libertad.
- $p$, $q$: órdenes del modelo ajustado.
:::

## Cómo usar la visualización

Es la visualización de las pruebas de portmanteau con el estadístico de Box-Pierce seleccionado. Al reproducir, cada barra del correlograma aporta $n\,r_k^2$ a la suma, que crece en una barra horizontal junto al valor crítico de la ji cuadrada al 5 %. Un interruptor muestra al lado el estadístico de Ljung-Box calculado con las mismas autocorrelaciones, y los controles cambian la serie, el número de datos y los rezagos de la prueba.

Experimentos sugeridos: con 30 observaciones, comparar los dos estadísticos y ver que Box-Pierce es menor; con 1000, observar que casi coinciden.

## Ejemplo

Con los residuos del ejemplo de Ljung-Box ($n = 100$, $r_1 = 0.15$, $r_2 = -0.10$, $r_3 = 0.12$):

1. $Q_{BP} = 100\,(0.0225 + 0.01 + 0.0144) = 100 \times 0.0469 = 4.69$.
2. Ljung-Box daba $4.87$: la corrección aumenta el estadístico.
3. Ambos quedan por debajo de $7.81$, el cuantil 0.95 de $\chi^2_3$.

:::figura[Box-Pierce con las autocorrelaciones del ejemplo: Q = 4.69, junto al 4.87 de Ljung-Box; ambos por debajo de 7.81.]{componente="TimeSeriesDecomposer"}
```yaml
modo: portmanteau
variante: box-pierce
n: 100
autocorrelaciones: [0.15, -0.10, 0.12]
comparar: true
```
:::

## Propiedades

- **Relación con Ljung-Box.** $Q_{LB} = n\sum_{k=1}^{h} \frac{n + 2}{n - k}\,r_k^2$: cada término de Box-Pierce se multiplica por $(n + 2)/(n - k) > 1$, así que $Q_{LB} > Q_{BP}$ siempre que alguna $r_k$ sea distinta de cero.
- **Asintóticamente equivalentes.** Cuando $n$ crece con $h$ fijo, el cociente de los dos estadísticos tiende a 1.
- **Conservadora en muestras pequeñas.** Rechaza menos de lo que su nivel nominal indica.

:::figura[Con 30 datos y h = 10, el estadístico de Box-Pierce queda claramente por debajo del de Ljung-Box.]{componente="TimeSeriesDecomposer"}
```yaml
modo: portmanteau
variante: box-pierce
serie: ar1
phi: 0.3
n: 30
h: 10
comparar: true
```
:::

:::figura[Con 1000 datos y h = 10, los dos estadísticos casi coinciden.]{componente="TimeSeriesDecomposer"}
```yaml
modo: portmanteau
variante: box-pierce
serie: ar1
phi: 0.3
n: 1000
h: 10
comparar: true
```
:::

## Errores comunes

- **Usarla con muestras pequeñas.** Ahí conviene la [[prueba-de-ljung-box]].
- **No descontar los parámetros del modelo.** Los grados de libertad se reducen en $p + q$.
- **Probar muchos valores de $h$ y quedarse con el que conviene.** Es una forma de buscar significancia.

## Conexiones

Es la versión original de la [[prueba-de-ljung-box]], resume el [[correlograma]] y usa la [[distribucion-chi-cuadrada]] como referencia. Se aplica en el [[diagnostico-de-residuos-en-series-temporales]].

## Formulario

:::formula[Estadístico de Box-Pierce]
$$
Q_{BP} = n\sum_{k=1}^{h} r_k^2 \ \sim\ \chi^2_{h - p - q}
$$

- $n$: longitud; $h$: rezagos; $r_k$: autocorrelaciones muestrales; $p$, $q$: órdenes del modelo.
:::
