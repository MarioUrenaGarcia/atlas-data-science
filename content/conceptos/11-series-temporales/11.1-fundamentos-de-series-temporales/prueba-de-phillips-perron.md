---
id: prueba-de-phillips-perron
titulo: Prueba de Phillips-Perron
titulo_en: Phillips-Perron test
alias:
  - prueba PP
  - Z tau de Phillips-Perron
modulo: 11
submodulo: '11.1'
orden: 21
nivel: avanzado
prerrequisitos:
  - prueba-de-dickey-fuller-aumentada
etiquetas:
  - raíz unitaria
  - pruebas de hipótesis
  - varianza de largo plazo
  - corrección no paramétrica
resumen: >
  La prueba de Phillips-Perron usa la regresión de Dickey-Fuller sin diferencias rezagadas y corrige el estadístico t de
  forma no paramétrica con la varianza de largo plazo de los residuos, para tolerar autocorrelación y heterocedasticidad.
formula: 'Z_\tau = \sqrt{\frac{\hat{\gamma}_0}{\hat{\lambda}^2}}\,\tau - \frac{\hat{\lambda}^2 - \hat{\gamma}_0}{2\hat{\lambda}}\cdot\frac{T\,\operatorname{ee}(\hat{\gamma})}{s}'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: raiz-unitaria
    prueba: phillips-perron
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

La prueba de Dickey-Fuller aumentada combate la autocorrelación agregando diferencias rezagadas a la regresión, lo que obliga a elegir cuántas. Phillips y Perron propusieron otro camino: dejar la regresión simple, sin rezagos, y corregir después el estadístico. La corrección usa la diferencia entre dos varianzas de los residuos: la de corto plazo, que ignora la autocorrelación, y la de largo plazo, que la incluye. Si los residuos son ruido blanco, ambas coinciden y no hay corrección; si están autocorrelacionados, la corrección ajusta el estadístico para que tenga la misma distribución que el de Dickey-Fuller.

La ventaja es que la corrección no supone un modelo particular para la autocorrelación y tolera heterocedasticidad. La desventaja es que, en muestras finitas, puede rechazar de más cuando hay autocorrelación negativa fuerte, como la que deja un MA con coeficiente cercano a $-1$.

## Definición

:::definicion[Prueba de Phillips-Perron]
Se estima $\Delta y_t = \alpha + \gamma\,y_{t-1} + u_t$ (con o sin constante y tendencia), con estadístico $\tau = \hat{\gamma}/\operatorname{ee}(\hat{\gamma})$, varianza residual $s^2$ y residuos $\hat{u}_t$. Con $\hat{\gamma}_0 = \frac{1}{T}\sum \hat{u}_t^2$ y la varianza de largo plazo $\hat{\lambda}^2$ de los residuos, el estadístico corregido es

$$
Z_\tau = \sqrt{\frac{\hat{\gamma}_0}{\hat{\lambda}^2}}\,\tau - \frac{\hat{\lambda}^2 - \hat{\gamma}_0}{2\hat{\lambda}}\cdot\frac{T\,\operatorname{ee}(\hat{\gamma})}{s},
$$

que se compara con los mismos valores críticos de la prueba de Dickey-Fuller.
:::

:::nota[Qué significa cada símbolo]
- $\tau$: estadístico $t$ sin corregir; $\hat{\gamma}$: coeficiente del nivel rezagado.
- $\operatorname{ee}(\hat{\gamma})$: su error estándar; $s$: desviación estándar residual de la regresión.
- $\hat{\gamma}_0$: varianza de corto plazo de los residuos; $\hat{\lambda}^2$: varianza de largo plazo.
- $T$: número de observaciones de la regresión; $Z_\tau$: estadístico corregido.
:::

## Cómo usar la visualización

Es la visualización de las pruebas de raíz unitaria con la prueba de Phillips-Perron seleccionada. Se simulan 400 series de una caminata aleatoria con errores MA(1) cuyo coeficiente $\theta$ se controla, y se comparan dos histogramas: el de $\tau$ de la regresión de Dickey-Fuller sin rezagos ni corrección y el de $Z_\tau$ corregido, ambos con el valor crítico de Dickey-Fuller al 5 %. Las lecturas dan la proporción de rechazos de cada estadístico.

Experimentos sugeridos: con $\theta = 0$, ver que la corrección casi no cambia nada; con $\theta = 0.6$, observar que la corrección acerca los rechazos al 5 %; con $\theta = -0.8$, notar que las dos versiones rechazan de más.

## Ejemplo

Una regresión con constante sobre $T = 150$ datos da $\tau = -2.40$, $\operatorname{ee}(\hat{\gamma}) = 0.02$, $s = 1.0$, $\hat{\gamma}_0 = 0.99$ y $\hat{\lambda}^2 = 1.44$.

1. Factor de escala: $\sqrt{0.99/1.44} = 0.829$; primer término $0.829 \times (-2.40) = -1.99$.
2. Corrección: $\dfrac{1.44 - 0.99}{2 \times 1.2} \cdot \dfrac{150 \times 0.02}{1.0} = 0.1875 \times 3 = 0.5625$.
3. $Z_\tau = -1.99 - 0.56 = -2.55$.
4. El valor crítico al 5 % con constante es cerca de $-2.88$; no se rechaza la raíz unitaria.

:::figura[Errores MA con θ = 0.6: τ sin corregir rechaza en solo 2 % de las series y Z_τ en 3.25 %, más cerca del 5 % nominal.]{componente="ARMAGenerator"}
```yaml
modo: raiz-unitaria
prueba: phillips-perron
phi: 1
theta: 0.6
n: 150
```
:::

## Propiedades

- **Misma distribución límite que Dickey-Fuller.** Por eso comparte valores críticos.
- **Robusta a heterocedasticidad** y a formas generales de autocorrelación débil.
- **Distorsión con MA negativo.** Con errores MA de coeficiente cercano a $-1$, el tamaño real puede ser mucho mayor que el nominal.

:::figura[Errores MA con θ = -0.8: los dos estadísticos rechazan la raíz unitaria en una proporción muy superior al 5 %, aunque la serie sí tiene raíz unitaria.]{componente="ARMAGenerator"}
```yaml
modo: raiz-unitaria
prueba: phillips-perron
phi: 1
theta: -0.8
n: 150
```
:::

:::figura[Errores sin autocorrelación, θ = 0: τ y Z_τ dan histogramas casi iguales y rechazan cerca del 5 %.]{componente="ARMAGenerator"}
```yaml
modo: raiz-unitaria
prueba: phillips-perron
phi: 1
theta: 0
n: 150
```
:::

## Errores comunes

- **Compararla con la $t$ de Student.** Usa los valores críticos de Dickey-Fuller.
- **Ignorar la elección de rezagos de la varianza de largo plazo.** Cambia el resultado, igual que en la [[prueba-kpss]].
- **Preferirla siempre a la ADF.** En muestras pequeñas con autocorrelación negativa, la ADF es más confiable.

## Conexiones

Es una alternativa a la [[prueba-de-dickey-fuller-aumentada]] y usa la misma varianza de largo plazo que la [[prueba-kpss]]. Sirve para decidir la [[diferenciacion]].

## Formulario

:::formula[Estadístico de Phillips-Perron]
$$
Z_\tau = \sqrt{\frac{\hat{\gamma}_0}{\hat{\lambda}^2}}\,\tau - \frac{\hat{\lambda}^2 - \hat{\gamma}_0}{2\hat{\lambda}}\cdot\frac{T\,\operatorname{ee}(\hat{\gamma})}{s}
$$

- $\tau$: estadístico de Dickey-Fuller sin rezagos; $\hat{\gamma}_0$, $\hat{\lambda}^2$: varianzas de corto y largo plazo.
- $T$: observaciones; $\operatorname{ee}(\hat{\gamma})$: error estándar; $s$: desviación estándar residual.
:::
