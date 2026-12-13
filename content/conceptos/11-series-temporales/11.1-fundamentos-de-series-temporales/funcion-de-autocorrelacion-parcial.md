---
id: funcion-de-autocorrelacion-parcial
titulo: Función de autocorrelación parcial (PACF)
titulo_en: Partial autocorrelation function (PACF)
alias:
  - PACF
  - autocorrelación parcial
modulo: 11
submodulo: '11.1'
orden: 15
nivel: intermedio
prerrequisitos:
  - funcion-de-autocorrelacion
  - correlacion-parcial
etiquetas:
  - dependencia temporal
  - identificación de modelos
  - modelos AR
  - Durbin-Levinson
resumen: >
  La autocorrelación parcial en el rezago k es la correlación entre y_t y y_{t-k} después de quitar el efecto de los
  rezagos intermedios. Se anula después del rezago p en un AR(p), lo que ayuda a elegir su orden.
formula: '\phi_{kk} = \operatorname{Corr}(Y_t - \hat{Y}_t,\ Y_{t-k} - \hat{Y}_{t-k})'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: pacf
referencias:
  - clave: brockwell-davis
  - clave: shumway-stoffer
publicado: true
---

## Intuición

En un AR(1), el valor de hoy depende directamente solo del de ayer. Aun así, está correlacionado con el de anteayer, porque anteayer influyó en ayer y ayer influye en hoy. La autocorrelación del rezago 2 mezcla esa influencia indirecta con cualquier influencia directa. La **autocorrelación parcial** separa las dos: mide la correlación entre $y_t$ y $y_{t-2}$ una vez que se ha descontado lo que ambos comparten a través de $y_{t-1}$.

En la práctica equivale a preguntar, en una regresión de $y_t$ sobre sus $k$ rezagos más recientes, cuánto vale el coeficiente del último. Si la serie es un AR(1), al agregar el rezago 2 su coeficiente es cero: ya no aporta nada. Por eso la PACF de un AR(p) se corta después del rezago $p$, mientras que su ACF decae poco a poco. Con los MA pasa lo contrario. Mirar juntas la ACF y la PACF es la herramienta clásica para proponer el orden de un modelo.

## Definición

:::definicion[Autocorrelación parcial]
Para un proceso estacionario, la **autocorrelación parcial** en el rezago $k$, $\phi_{kk}$, es el último coeficiente de la mejor predicción lineal de $Y_t$ con $Y_{t-1}, \dots, Y_{t-k}$:

$$
\hat{Y}_t = \phi_{k1} Y_{t-1} + \cdots + \phi_{kk} Y_{t-k}.
$$

Equivalentemente, es la correlación entre $Y_t$ y $Y_{t-k}$ después de restarles su proyección lineal sobre $Y_{t-1}, \dots, Y_{t-k+1}$. Se calcula a partir de las autocorrelaciones con la recursión de **Durbin-Levinson**:

$$
\phi_{kk} = \frac{\rho(k) - \sum_{j=1}^{k-1} \phi_{k-1,j}\,\rho(k - j)}{1 - \sum_{j=1}^{k-1} \phi_{k-1,j}\,\rho(j)}, \qquad \phi_{kj} = \phi_{k-1,j} - \phi_{kk}\,\phi_{k-1,k-j}.
$$
:::

:::nota[Qué significa cada símbolo]
- $\phi_{kk}$: autocorrelación parcial en el rezago $k$.
- $\phi_{kj}$: coeficiente del rezago $j$ en la predicción con $k$ rezagos.
- $\rho(k)$: autocorrelación en el rezago $k$.
- $\hat{Y}_t$: mejor predicción lineal de $Y_t$ con sus $k$ rezagos.
:::

## Cómo usar la visualización

Arriba se genera la serie del modelo elegido; abajo, la ACF y la PACF lado a lado, con barras muestrales, puntos teóricos y la banda $\pm 1.96/\sqrt{n}$. Al reproducir, la PACF se calcula rezago por rezago con la recursión de Durbin-Levinson y el encabezado muestra el cálculo del paso con los números muestrales. Los controles cambian los coeficientes AR de rezagos 1 y 2, el coeficiente MA y la longitud de la serie.

Experimentos sugeridos: con un AR(2), ver que la PACF se corta después del rezago 2 mientras la ACF decae; con un MA(1), observar el patrón opuesto.

## Ejemplo

Para un AR(1) con $\phi = 0.6$, las autocorrelaciones son $\rho(1) = 0.6$ y $\rho(2) = 0.36$.

1. $\phi_{11} = \rho(1) = 0.6$.
2. $\phi_{22} = \dfrac{\rho(2) - \phi_{11}\rho(1)}{1 - \phi_{11}\rho(1)} = \dfrac{0.36 - 0.36}{1 - 0.36} = 0$.
3. El rezago 2 no aporta nada una vez conocido el rezago 1, como corresponde a un AR(1).

:::figura[Un AR(1) con φ = 0.6 y 500 datos: la PACF teórica vale 0.6 en el rezago 1 y cero después, y las barras muestrales de los rezagos siguientes quedan dentro de la banda o cerca de ella.]{componente="ARMAGenerator"}
```yaml
modo: pacf
ar: [0.6]
n: 500
```
:::

## Propiedades

- **AR(p).** $\phi_{kk} = 0$ para $k > p$, y $\phi_{pp} = \phi_p$.
- **MA(q).** La PACF decae sin cortarse.
- **Banda.** Para ruido blanco, las PACF muestrales son aproximadamente $\mathcal{N}(0, 1/n)$.

:::figura[Un AR(2) con φ₁ = 0.5 y φ₂ = 0.3: la PACF se corta después del rezago 2 y su valor teórico en ese rezago es 0.3, igual a φ₂.]{componente="ARMAGenerator"}
```yaml
modo: pacf
ar: [0.5, 0.3]
n: 500
```
:::

:::figura[Un MA(1) con θ = 0.8: la ACF se corta después del rezago 1 y la PACF decae alternando de signo.]{componente="ARMAGenerator"}
```yaml
modo: pacf
ar: []
ma: [0.8]
n: 500
```
:::

## Errores comunes

- **Leer cada barra fuera de la banda como un rezago necesario.** Con muchos rezagos, alguna sale por azar.
- **Calcular la PACF de una serie no estacionaria.** El primer valor queda cerca de 1 y el resto no se interpreta.

:::figura[Un AR(1) con φ = 0.99, casi una caminata aleatoria: la PACF muestral del rezago 1 queda cerca de 1.]{componente="ARMAGenerator"}
```yaml
modo: pacf
ar: [0.99]
n: 300
```
:::
- **Confundir PACF con el coeficiente de la regresión con todos los rezagos.** Es el último coeficiente de la regresión con exactamente $k$ rezagos.

## Conexiones

Complementa la [[funcion-de-autocorrelacion]] y aplica la [[correlacion-parcial]] a rezagos. Se lee en el [[correlograma]] y sirve para la [[identificacion-de-ordenes-con-acf-y-pacf]] del [[modelo-autorregresivo-ar-p]].

## Formulario

:::formula[Recursión de Durbin-Levinson]
$$
\phi_{kk} = \frac{\rho(k) - \sum_{j=1}^{k-1} \phi_{k-1,j}\,\rho(k - j)}{1 - \sum_{j=1}^{k-1} \phi_{k-1,j}\,\rho(j)}
$$

- $\rho(k)$: autocorrelación; $\phi_{k-1,j}$: coeficientes de la predicción con $k - 1$ rezagos.
:::

:::formula[Actualización de coeficientes]
$$
\phi_{kj} = \phi_{k-1,j} - \phi_{kk}\,\phi_{k-1,k-j}, \quad j = 1, \dots, k - 1
$$

- $\phi_{kj}$: coeficiente del rezago $j$ con $k$ rezagos; $\phi_{kk}$: autocorrelación parcial.
:::
