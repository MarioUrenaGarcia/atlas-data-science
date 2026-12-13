---
id: causalidad-de-granger
titulo: Causalidad de Granger
titulo_en: Granger causality
alias:
  - prueba de Granger
  - precedencia predictiva
modulo: 11
submodulo: '11.4'
orden: 2
nivel: avanzado
prerrequisitos:
  - vectores-autorregresivos-var
  - distribucion-f-de-snedecor
etiquetas:
  - predicción
  - pruebas de hipótesis
  - multivariado
  - causalidad
resumen: >
  Una serie x causa en el sentido de Granger a otra serie y si el pasado de x mejora la predicción de y más allá de lo que
  logra el pasado de y. Se prueba con una prueba F que compara dos regresiones.
formula: 'F = \frac{(\mathrm{SCR}_0 - \mathrm{SCR}_1)/p}{\mathrm{SCR}_1/(n - 2p - 1)}'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: granger
    xHaciaY: 0.3
    yHaciaX: 0.3
referencias:
  - clave: shumway-stoffer
  - clave: hyndman-fpp
publicado: true
---

## Intuición

¿Las búsquedas en internet sobre "síntomas de gripe" anticipan los casos de gripe en hospitales? Para responderlo con datos, Granger propuso una prueba concreta: se pronostican los casos usando solo los casos pasados, y luego usando además las búsquedas pasadas. Si el segundo pronóstico es significativamente mejor, se dice que las búsquedas **causan en el sentido de Granger** a los casos.

El nombre engaña. No dice que las búsquedas provoquen los casos; dice que contienen información útil para predecirlos que no estaba en los casos pasados. Ambas podrían reaccionar a una tercera causa, como un brote, con distintas demoras. Es una noción de **precedencia predictiva**, útil para pronosticar y para explorar relaciones, pero no para afirmar mecanismos.

## Definición

:::definicion[Prueba de causalidad de Granger]
Con $p$ rezagos, se comparan el modelo restringido

$$
y_t = a_0 + \sum_{j=1}^{p} a_j y_{t-j} + u_t
$$

y el no restringido

$$
y_t = a_0 + \sum_{j=1}^{p} a_j y_{t-j} + \sum_{j=1}^{p} b_j x_{t-j} + v_t.
$$

Bajo $H_0: b_1 = \cdots = b_p = 0$ ($x$ no causa a $y$ en el sentido de Granger), el estadístico

$$
F = \frac{(\mathrm{SCR}_0 - \mathrm{SCR}_1)/p}{\mathrm{SCR}_1/(n - 2p - 1)}
$$

sigue aproximadamente una distribución $F$ con $p$ y $n - 2p - 1$ grados de libertad.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: serie que se predice; $x_t$: serie candidata a predictora.
- $a_j$, $b_j$: coeficientes de los rezagos de $y$ y de $x$; $p$: número de rezagos.
- $\mathrm{SCR}_0$, $\mathrm{SCR}_1$: sumas de cuadrados de residuos del modelo restringido y del no restringido.
- $n$: observaciones usadas en las regresiones.
:::

## Cómo usar la visualización

Se simulan dos series de un VAR(1) en el que cada una tiene persistencia 0.5, el valor de ayer de $x$ entra en $y$ con el coeficiente $b$ y el de $y$ entra en $x$ con el coeficiente $c$. Al reproducir, las series aparecen por tramos; después la prueba $F$ con un rezago se hace en los dos sentidos, uno por paso. Las barras comparan la suma de cuadrados de los residuos sin el rezago de la otra serie ($\mathrm{SCR}_0$) y con él ($\mathrm{SCR}_1$), y el encabezado arma el estadístico $F$.

Experimentos sugeridos: poner $c = 0$ y ver que el valor p de $y$ hacia $x$ se vuelve grande; reducir $n$ a 50 y observar que un efecto de 0.3 puede pasar inadvertido; poner efectos en ambos sentidos y comprobar que la prueba detecta los dos.

## Ejemplo

Con $n = 200$ datos y $p = 1$ quedan 199 ecuaciones útiles. La regresión de $y_t$ sobre $y_{t-1}$ da $\mathrm{SCR}_0 = 234.20$; al agregar $x_{t-1}$, $\mathrm{SCR}_1 = 211.02$.

1. Numerador: $(234.20 - 211.02)/1 = 23.18$.
2. Denominador: $211.02/(199 - 3) = 1.077$.
3. $F = 23.18/1.077 = 21.53$, con 1 y 196 grados de libertad: valor p menor que 0.001.
4. Se concluye que el pasado de $x$ ayuda a predecir $y$. En el sentido contrario, $F = 0.32$ y el valor p es 0.574.

:::figura[Las series del ejemplo, con efecto 0.3 de x sobre y y ninguno de y sobre x: F = 21.53 con valor p menor que 0.001 hacia y, y F = 0.32 con valor p 0.574 en el sentido contrario.]{componente="ARMAGenerator"}
```yaml
modo: granger
xHaciaY: 0.3
yHaciaX: 0
n: 200
semilla: 1
```
:::

## Propiedades

- **Direccional.** Puede haber causalidad en un sentido, en ambos o en ninguno.
- **Requiere estacionariedad** o el tratamiento adecuado de raíces unitarias y cointegración.
- **Sensible a $p$.** Pocos rezagos pueden ocultar efectos tardíos; muchos reducen la potencia.

## Errores comunes

- **Leerla como causalidad real.** Una tercera variable puede producir la precedencia.
- **Aplicarla a series con raíz unitaria sin diferenciar.** La distribución $F$ deja de ser válida.
- **Omitir variables relevantes.** La conclusión depende del conjunto de variables incluido.

## Conexiones

Se formula dentro de los [[vectores-autorregresivos-var]] y usa la [[distribucion-f-de-snedecor|distribución F]]. La [[correlacion-cruzada]] explora la misma precedencia de forma descriptiva, y la causalidad en sentido estricto se estudia con la inferencia causal.

## Formulario

:::formula[Estadístico F de Granger]
$$
F = \frac{(\mathrm{SCR}_0 - \mathrm{SCR}_1)/p}{\mathrm{SCR}_1/(n - 2p - 1)} \sim F_{p,\ n - 2p - 1}
$$

- $\mathrm{SCR}_0$, $\mathrm{SCR}_1$: sumas de cuadrados residuales; $p$: rezagos; $n$: observaciones.
:::
