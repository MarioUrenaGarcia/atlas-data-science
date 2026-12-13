---
id: exponente-de-hurst
titulo: Exponente de Hurst
titulo_en: Hurst exponent
alias:
  - análisis de rango reescalado
  - R/S
  - exponente H
modulo: 11
submodulo: '11.3'
orden: 18
nivel: avanzado
prerrequisitos:
  - modelo-arfima-y-memoria-larga
etiquetas:
  - memoria larga
  - persistencia
  - escalamiento
  - rango reescalado
resumen: >
  El exponente de Hurst H mide la persistencia de una serie por cómo crece su rango acumulado con el tamaño de la ventana.
  H = 0.5 indica memoria corta; H > 0.5, persistencia; H < 0.5, antipersistencia.
formula: '\mathbb{E}\left[\frac{R(n)}{S(n)}\right] \approx C\,n^{H}'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: hurst
    d: 0.4
referencias:
  - clave: brockwell-davis
publicado: true
---

## Intuición

Hurst quería saber qué tan grande debía ser una presa en el Nilo para guardar el agua de los años húmedos y soltarla en los secos. Para eso calculó, en ventanas de distintos tamaños, cuánto se desviaba el volumen acumulado respecto a lo que se habría acumulado con el caudal promedio: el **rango** entre el máximo y el mínimo de esas desviaciones acumuladas, dividido entre la desviación estándar para quitar las unidades.

Para un proceso sin memoria, ese rango reescalado crece como la raíz cuadrada del tamaño de la ventana: si la ventana se cuadruplica, el rango se duplica. Hurst encontró que en el Nilo crecía más rápido, como el tamaño elevado a 0.7 aproximadamente. Ese exponente, $H$, resume la persistencia: con $H > 0.5$, a los periodos altos les siguen periodos altos más de lo que el azar explicaría; con $H < 0.5$, la serie tiende a revertir más rápido.

## Definición

:::definicion[Exponente de Hurst por rango reescalado]
Para una ventana de $n$ observaciones con media $\bar{x}$, se forman las desviaciones acumuladas $Z_k = \sum_{i=1}^{k} (x_i - \bar{x})$, el rango $R(n) = \max_k Z_k - \min_k Z_k$ y la desviación estándar $S(n)$. El **exponente de Hurst** $H$ es tal que

$$
\mathbb{E}\left[\frac{R(n)}{S(n)}\right] \approx C\,n^{H}.
$$

Se estima con la pendiente de la regresión de $\log(R/S)$ sobre $\log n$ para varios tamaños de ventana. Para un ARFIMA, $H = d + 0.5$.
:::

:::nota[Qué significa cada símbolo]
- $x_i$: observaciones de la ventana; $\bar{x}$: su media; $n$: tamaño de la ventana.
- $Z_k$: suma acumulada de desviaciones hasta $k$.
- $R(n)$: rango de las sumas acumuladas; $S(n)$: desviación estándar.
- $H$: exponente de Hurst; $C$: constante; $d$: orden fraccionario del ARFIMA.
:::

## Cómo usar la visualización

Se simula una serie ARFIMA de 2048 datos con el $d$ del control, para la que $H = d + 0.5$. Al reproducir, cada paso divide la serie en ventanas de un tamaño, de 8 a 512, calcula el rango reescalado promedio $R/S$ y agrega el punto al panel en escala logarítmica en ambos ejes, junto a una recta punteada de pendiente 0.5, la de la memoria corta. Al final, la lectura da la pendiente ajustada $\hat{H}$ y la compara con el valor teórico.

Experimentos sugeridos: con $d = 0$, ruido blanco, comparar los puntos con la recta de pendiente 0.5; con $d = 0.4$, ver cómo se separan hacia arriba; con $d$ negativo, ver una pendiente menor que 0.5.

## Ejemplo

Para una serie de 2048 datos se obtienen $R/S = 8.03$ con ventanas de 32 observaciones y $R/S = 25.64$ con ventanas de 128.

1. $\hat{H} = \dfrac{\log 25.64 - \log 8.03}{\log 128 - \log 32} = \dfrac{\log 3.19}{\log 4} = \dfrac{1.161}{1.386} = 0.84$.
2. Con ruido blanco se esperaría que $R/S$ se duplicara, de 8.03 a unos 16, al cuadruplicar la ventana.
3. Con los siete tamaños, de 8 a 512, la pendiente es 0.784: la serie es persistente; si viene de un ARFIMA, $d \approx 0.28$.

:::figura[La serie del ejemplo, un ARFIMA con d = 0.3: R/S vale 8.03 con ventanas de 32 y 25.64 con ventanas de 128, y la pendiente con los siete tamaños es 0.784.]{componente="ARMAGenerator"}
```yaml
modo: hurst
d: 0.3
semilla: 1
```
:::

## Propiedades

- **Interpretación.** $H = 0.5$: memoria corta; $0.5 < H < 1$: persistencia; $0 < H < 0.5$: antipersistencia.
- **Sesgo en muestras pequeñas.** El estimador de R/S tiende a dar valores algo mayores que 0.5 aun con ruido blanco; se usa la corrección de Anis-Lloyd o métodos alternativos.
- **Autosimilitud.** En el movimiento browniano fraccionario, $H$ es el exponente de escala de los incrementos.

## Errores comunes

- **Concluir memoria larga con $\hat{H} = 0.55$ en pocos datos.** Puede ser sesgo del estimador.
- **Aplicarlo a series con tendencia.** La tendencia infla el rango acumulado.
- **Confundir persistencia de corto plazo con memoria larga.** Un AR(1) con coeficiente alto también da $\hat{H}$ alto en ventanas pequeñas.

:::figura[Con ruido blanco, d = 0, el estimador da 0.575: el sesgo de R/S en ventanas pequeñas lo deja por encima de 0.5 sin que haya memoria larga.]{componente="ARMAGenerator"}
```yaml
modo: hurst
d: 0
semilla: 1
```
:::

## Conexiones

Mide la memoria del [[modelo-arfima-y-memoria-larga]] con $H = d + 0.5$ y complementa la [[funcion-de-autocorrelacion]] para detectar persistencia. Se relaciona con la [[estacionariedad-en-series-temporales]] y con el escalamiento de la [[caminata-aleatoria-como-serie-temporal]].

## Formulario

:::formula[Ley de escala de R/S]
$$
\mathbb{E}\left[\frac{R(n)}{S(n)}\right] \approx C\,n^{H}
$$

- $R(n)$: rango de desviaciones acumuladas; $S(n)$: desviación estándar; $n$: ventana.
:::

:::formula[Estimación por dos ventanas]
$$
\hat{H} = \frac{\log(R/S)_2 - \log(R/S)_1}{\log n_2 - \log n_1}
$$

- $(R/S)_1$, $(R/S)_2$: valores en ventanas de tamaños $n_1$ y $n_2$.
:::

:::formula[Relación con ARFIMA]
$$
H = d + 0.5
$$

- $d$: orden de diferenciación fraccionario.
:::
