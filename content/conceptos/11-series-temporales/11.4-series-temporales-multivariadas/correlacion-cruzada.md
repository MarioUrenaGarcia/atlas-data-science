---
id: correlacion-cruzada
titulo: Correlación cruzada
titulo_en: Cross-correlation
alias:
  - función de correlación cruzada
  - CCF
  - correlación con rezago
modulo: 11
submodulo: '11.4'
orden: 5
nivel: intermedio
prerrequisitos:
  - funcion-de-autocorrelacion
etiquetas:
  - multivariado
  - rezagos
  - indicadores adelantados
  - correlación
resumen: >
  La correlación cruzada mide la correlación entre una serie y otra desplazada h periodos. Su pico indica con qué retraso
  una serie acompaña a la otra, pero solo se interpreta bien después de preblanquear.
formula: '\rho_{xy}(h) = \operatorname{Corr}(x_{t+h},\ y_t)'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: correlacion-cruzada
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Los permisos de construcción que se otorgan hoy anticipan la venta de cemento de dentro de unos meses. Para saber cuántos, se puede correlacionar la venta de cemento con los permisos desplazados uno, dos, tres meses hacia atrás, y ver en qué desplazamiento la correlación es más alta. Esa función del desplazamiento es la **correlación cruzada**.

El problema es que dos series con mucha autocorrelación propia, aunque sean independientes entre sí, producen correlaciones cruzadas grandes por casualidad: cada una se parece a sí misma de un mes a otro, y eso basta para que cualquier desplazamiento dé una correlación aparente. La solución es **preblanquear**: ajustar a la serie de entrada un modelo ARMA, quitarle esa autocorrelación, aplicar el mismo filtro a la salida, y solo entonces calcular la correlación cruzada. Así las barras que sobresalen reflejan una relación real entre las dos.

## Definición

:::definicion[Correlación cruzada]
Para dos series estacionarias, la **función de correlación cruzada** es

$$
\rho_{xy}(h) = \operatorname{Corr}(x_{t+h},\ y_t) = \frac{\gamma_{xy}(h)}{\sigma_x \sigma_y},
$$

con $\gamma_{xy}(h) = \operatorname{Cov}(x_{t+h}, y_t)$. Se estima con

$$
r_{xy}(h) = \frac{\frac{1}{n}\sum_t (x_{t+h} - \bar{x})(y_t - \bar{y})}{s_x s_y}.
$$

A diferencia de la autocorrelación, no es simétrica: $\rho_{xy}(h) = \rho_{yx}(-h)$, pero en general $\rho_{xy}(h) \ne \rho_{xy}(-h)$.
:::

:::nota[Qué significa cada símbolo]
- $x_t$, $y_t$: las dos series; $h$: desplazamiento, positivo o negativo.
- $\gamma_{xy}(h)$: covarianza cruzada; $\sigma_x$, $\sigma_y$: desviaciones estándar.
- $r_{xy}(h)$: estimación muestral; $\bar{x}$, $\bar{y}$: medias; $s_x$, $s_y$: desviaciones muestrales.
:::

## Cómo usar la visualización

Se simulan una entrada $x$, un AR(1) con la autocorrelación del control, y una salida $y_t = 2\,x_{t-d} + \varepsilon_t$ con el retraso $d$ del otro control; un interruptor la vuelve independiente de la entrada, con la misma autocorrelación. La barra de pasos muestra las series, después la correlación cruzada $r_{xy}(h) = \operatorname{Corr}(x_{t+h}, y_t)$ sin preblanquear y al final la de las dos series filtradas con el AR(1) estimado para la entrada, ambas con la banda $\pm 1.96/\sqrt{n}$.

Experimentos sugeridos: con salida independiente y entrada muy autocorrelacionada, ver barras grandes sin preblanquear que desaparecen al preblanquear; con retraso 3, localizar el pico en $h = -3$; con autocorrelación 0, ver que ambas versiones coinciden.

## Ejemplo

La salida es $y_t = 2\,x_{t-3} + \varepsilon_t$, con $x_t$ ruido blanco de varianza 1 y $\varepsilon_t$ de varianza 1.

1. $\operatorname{Cov}(x_{t-3}, y_t) = 2$; $\sigma_x = 1$, $\sigma_y = \sqrt{4 + 1} = 2.24$.
2. Con la convención $\rho_{xy}(h) = \operatorname{Corr}(x_{t+h}, y_t)$, el pico está en $h = -3$: $2/2.24 = 0.894$.
3. En cualquier otro desplazamiento la correlación es cero.

:::figura[El caso del ejemplo, entrada de ruido blanco y salida con retraso 3: el pico está en h = -3 y vale 0.906 en esta muestra, cerca del 0.894 teórico.]{componente="ARMAGenerator"}
```yaml
modo: correlacion-cruzada
retraso: 3
phi: 0
semilla: 1
```
:::

## Propiedades

- **Asimetría.** El signo del desplazamiento indica cuál serie va adelante.
- **Banda.** Si las series son independientes y al menos una es ruido blanco, $r_{xy}(h)$ es aproximadamente $\mathcal{N}(0, 1/n)$.
- **Correlación espuria.** Si ambas series son autocorrelacionadas, la varianza de $r_{xy}(h)$ puede ser mucho mayor que $1/n$.

## Errores comunes

- **Confundir la convención de signo.** Algunos programas usan $\operatorname{Corr}(x_t, y_{t+h})$.
- **Leer picos sin preblanquear.** La autocorrelación propia produce correlaciones cruzadas espurias.
- **Usarla con series con tendencia.** Dos tendencias crecientes cualesquiera dan correlación alta en todos los desplazamientos.

:::figura[Dos series independientes con autocorrelación 0.9: sin preblanquear, 18 de 21 barras salen de la banda; con preblanqueo, solo 3.]{componente="ARMAGenerator"}
```yaml
modo: correlacion-cruzada
phi: 0.9
independiente: true
semilla: 1
```
:::

## Conexiones

Extiende la [[funcion-de-autocorrelacion]] y el [[coeficiente-de-correlacion-de-pearson]] a dos series. Sirve para identificar [[modelos-de-funcion-de-transferencia]] y se complementa con la [[causalidad-de-granger]].

## Formulario

:::formula[Correlación cruzada]
$$
\rho_{xy}(h) = \frac{\operatorname{Cov}(x_{t+h}, y_t)}{\sigma_x \sigma_y}
$$

- $h$: desplazamiento; $\sigma_x$, $\sigma_y$: desviaciones estándar.
:::

:::formula[Simetría cruzada]
$$
\rho_{xy}(h) = \rho_{yx}(-h)
$$

- Intercambiar las series invierte el signo del desplazamiento.
:::
