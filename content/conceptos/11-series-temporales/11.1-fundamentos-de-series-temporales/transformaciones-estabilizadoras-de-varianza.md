---
id: transformaciones-estabilizadoras-de-varianza
titulo: Transformaciones estabilizadoras de varianza
titulo_en: Variance-stabilizing transformations
alias:
  - transformación logarítmica de una serie
  - Box-Cox en series temporales
  - estabilización de la varianza
modulo: 11
submodulo: '11.1'
orden: 11
nivel: intermedio
prerrequisitos:
  - componentes-de-una-serie
  - transformaciones-de-potencia
etiquetas:
  - transformaciones
  - varianza
  - logaritmo
  - Box-Cox
resumen: >
  Cuando la amplitud de las fluctuaciones crece con el nivel de la serie, una transformación como el logaritmo o Box-Cox
  la vuelve aproximadamente constante y convierte la estacionalidad multiplicativa en aditiva.
formula: 'w_t = \begin{cases} \log y_t & \lambda = 0 \\ (y_t^{\lambda} - 1)/\lambda & \lambda \ne 0 \end{cases}'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: varianza
referencias:
  - clave: hyndman-fpp
  - clave: shumway-stoffer
publicado: false
---

## Intuición

Las ventas mensuales de una aerolínea que crece mucho tienen picos de verano cada vez más altos: cuando vendía 100 mil boletos al mes, el pico era de 20 mil más; cuando vende un millón, es de 200 mil más. La forma del patrón se mantiene en proporción, pero su tamaño en boletos crece con el nivel. Esa varianza creciente estorba a los modelos que suponen fluctuaciones de tamaño constante.

El logaritmo resuelve el caso típico. Al tomar logaritmos, un aumento del 20 % es siempre el mismo salto, $\log 1.2 \approx 0.18$, sin importar el nivel, y la serie transformada tiene picos de altura parecida en todos los años. La familia de Box-Cox generaliza la idea con un parámetro $\lambda$: $\lambda = 1$ deja la serie casi igual, $\lambda = 0.5$ es la raíz cuadrada, útil para conteos, y $\lambda = 0$ es el logaritmo. Después de pronosticar en la escala transformada se regresa a la original.

## Definición

:::definicion[Transformación de Box-Cox en series temporales]
Para una serie positiva, la transformación de **Box-Cox** con parámetro $\lambda$ es

$$
w_t = \begin{cases} \log y_t, & \lambda = 0, \\[4pt] \dfrac{y_t^{\lambda} - 1}{\lambda}, & \lambda \ne 0, \end{cases}
$$

y su inversa es $y_t = \exp(w_t)$ si $\lambda = 0$ y $y_t = (\lambda w_t + 1)^{1/\lambda}$ en otro caso. El logaritmo estabiliza la varianza cuando la desviación estándar es proporcional al nivel; la raíz cuadrada, cuando la varianza es proporcional al nivel.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: serie original, positiva; $w_t$: serie transformada.
- $\lambda$: parámetro de la transformación.
- $\log$: logaritmo natural; $\exp$: su inversa.
:::

## Cómo usar la visualización

A la izquierda está una serie de pasajeros mensuales cuya oscilación estacional crece con el nivel; a la derecha, la misma serie transformada con Box-Cox. El control fija el $\lambda$ final y, al reproducir, $\lambda$ baja de 1 a ese valor en pasos de 0.1, con el encabezado mostrando la fórmula del paso. Abajo, las barras comparan la desviación estándar de cada año, dividida entre el promedio de las diez, en la escala original y en la transformada; las lecturas dan el cociente entre la mayor y la menor.

Experimentos sugeridos: bajar $\lambda$ de 1 a 0 y observar cómo las barras transformadas se acercan a 1; llevarlo a $-1$ y notar que ahora los primeros años quedan con más dispersión que los últimos.

## Ejemplo

Las ventas de dos meses de verano son 120 mil boletos en un año y 1.2 millones diez años después; los meses de invierno correspondientes, 100 mil y 1 millón.

1. Diferencia verano menos invierno en la escala original: 20 mil y 200 mil. Crece con el nivel.
2. En logaritmos: $\log 120000 - \log 100000 = \log 1.2 = 0.182$ y $\log 1200000 - \log 1000000 = 0.182$. Es la misma.
3. Un pronóstico de $\log y = 14.0$ con intervalo $\pm 0.1$ se regresa a la escala original como $e^{14.0} \approx 1.2$ millones, con intervalo de $e^{13.9}$ a $e^{14.1}$, que ya no es simétrico.

:::figura[Con λ = 0, el logaritmo: la oscilación estacional de los pasajeros queda del mismo tamaño en todos los años y las barras transformadas quedan cerca de 1.]{componente="TimeSeriesDecomposer"}
```yaml
modo: varianza
lambda: 0
```
:::

## Propiedades

- **Multiplicativo a aditivo.** Si $y_t = T_t S_t R_t$, entonces $\log y_t = \log T_t + \log S_t + \log R_t$.
- **Requiere valores positivos** para el logaritmo y para $\lambda \le 0$.
- **Sesgo al regresar.** $\exp$ de la media del logaritmo es la mediana, no la media, de la escala original; la corrección aproximada multiplica por $1 + \sigma_w^2/2$.

:::figura[Con λ = 0.5, la raíz cuadrada, la dispersión de los años se acerca a la del primero, pero los últimos años todavía oscilan más: la transformación se queda corta para esta serie.]{componente="TimeSeriesDecomposer"}
```yaml
modo: varianza
lambda: 0.5
```
:::

## Errores comunes

- **Aplicar el logaritmo a series con ceros.** No está definido; se usa otra transformación o se suma una constante con cuidado.
- **Olvidar regresar a la escala original.** El pronóstico en logaritmos no se reporta tal cual.
- **Tomar la media regresada como media.** Sin corrección, el pronóstico regresado es una mediana.

:::figura[Con λ = -1 la transformación se pasa: ahora los primeros años quedan con más dispersión que los últimos.]{componente="TimeSeriesDecomposer"}
```yaml
modo: varianza
lambda: -1
```
:::

## Conexiones

Es la aplicación a series de las [[transformaciones-de-potencia]]. Prepara la serie para la [[descomposicion-aditiva-y-multiplicativa]], porque convierte el caso multiplicativo en aditivo, y ayuda a alcanzar la [[estacionariedad-en-series-temporales]] junto con la [[diferenciacion]].

## Formulario

:::formula[Box-Cox]
$$
w_t = \begin{cases} \log y_t, & \lambda = 0, \\ (y_t^{\lambda} - 1)/\lambda, & \lambda \ne 0 \end{cases}
$$

- $y_t$: serie positiva; $w_t$: transformada; $\lambda$: parámetro.
:::

:::formula[Inversa]
$$
y_t = \begin{cases} \exp(w_t), & \lambda = 0, \\ (\lambda w_t + 1)^{1/\lambda}, & \lambda \ne 0 \end{cases}
$$

- $w_t$: valor en la escala transformada; $\lambda$: el mismo parámetro.
:::

:::formula[Corrección de sesgo en logaritmos]
$$
\mathbb{E}[y] \approx e^{\mu_w}\left(1 + \tfrac{\sigma_w^2}{2}\right)
$$

- $\mu_w$, $\sigma_w^2$: media y varianza del pronóstico en la escala logarítmica.
:::
