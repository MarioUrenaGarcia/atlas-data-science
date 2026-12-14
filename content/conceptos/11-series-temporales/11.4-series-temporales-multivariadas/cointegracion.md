---
id: cointegracion
titulo: Cointegración
titulo_en: Cointegration
alias:
  - series cointegradas
  - equilibrio de largo plazo
  - vector de cointegración
modulo: 11
submodulo: '11.4'
orden: 6
nivel: avanzado
prerrequisitos:
  - caminata-aleatoria-como-serie-temporal
  - estacionariedad-en-series-temporales
etiquetas:
  - raíz unitaria
  - largo plazo
  - multivariado
  - equilibrio
resumen: >
  Dos series no estacionarias están cointegradas si alguna combinación lineal de ellas es estacionaria. Cada una vaga sin
  rumbo, pero no pueden alejarse indefinidamente una de la otra.
formula: 'y_t,\ x_t \sim I(1),\qquad y_t - \beta x_t \sim I(0)'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: cointegracion
    beta: 1
    rho: 0.9
referencias:
  - clave: shumway-stoffer
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Un borracho camina sin rumbo por la calle, y su perro lo sigue sin correa. Cada uno, visto por separado, hace una caminata aleatoria: no hay un lugar al que regresen. Pero el perro nunca se aleja demasiado del dueño; si se separan, uno de los dos corrige. La distancia entre ellos sí es estable. Esa es la imagen clásica de la **cointegración**.

En economía aparece con frecuencia. El precio del maíz en Guadalajara y en Monterrey vagan con el mercado, pero si se separan mucho, conviene llevar maíz de una ciudad a la otra y la diferencia se cierra. El consumo y el ingreso crecen sin rumbo fijo, pero su cociente es estable. Detectar cointegración importa por dos razones: permite modelar el equilibrio de largo plazo, y evita la regresión espuria, porque regresar dos caminatas independientes da relaciones falsas, mientras que regresar dos series cointegradas da una relación real.

## Definición

:::definicion[Cointegración]
Dos series $y_t$ y $x_t$, ambas integradas de orden 1, están **cointegradas** si existe $\beta$ tal que

$$
u_t = y_t - \beta x_t
$$

es estacionaria. El vector $(1, -\beta)$ es el **vector de cointegración** y $u_t$, el **error de equilibrio**. Con $k$ series, puede haber hasta $k - 1$ relaciones de cointegración independientes; su número es el **rango de cointegración**.
:::

:::nota[Qué significa cada símbolo]
- $y_t$, $x_t$: series integradas de orden 1, $I(1)$.
- $\beta$: coeficiente de cointegración.
- $u_t$: desviación del equilibrio de largo plazo, estacionaria, $I(0)$.
- $k$: número de series.
:::

## Cómo usar la visualización

Se simulan dos precios en pesos por tonelada: $x_t$ es una caminata aleatoria y $y_t = \beta x_t + 200 + u_t$, con una desviación $u_t$ AR(1) cuya persistencia fija el control $\rho$. Un interruptor rompe la cointegración y hace de $y_t$ otra caminata independiente. Al reproducir, los precios aparecen por tramos y debajo la combinación $y_t - \beta x_t$; al final, las lecturas aplican la prueba de Dickey-Fuller a esa combinación.

Experimentos sugeridos: comparar la combinación con y sin cointegración; subir la persistencia cerca de 1 y ver cómo cuesta distinguir la cointegración; cambiar $\beta$ y observar que la combinación correcta sigue siendo estacionaria.

## Ejemplo

El precio del maíz en dos ciudades, en pesos por tonelada: $x_t$ es una caminata aleatoria y $y_t = x_t + 200 + u_t$ con $u_t = 0.7\,u_{t-1} + \varepsilon_t$.

1. Cada precio, por separado, no es estacionario.
2. La diferencia $y_t - x_t = 200 + u_t$ es estacionaria: el costo de transporte de 200 pesos más desviaciones que se corrigen.
3. Si un mes la diferencia llega a 350, el modelo anticipa que se reducirá: el 70 % del exceso de 150 sigue al mes siguiente, 105 pesos.

:::figura[Los precios del ejemplo con ρ = 0.7: la diferencia oscila alrededor de 200 y la prueba sobre ella da τ = -4.95, por debajo del valor crítico -2.88.]{componente="ARMAGenerator"}
```yaml
modo: cointegracion
beta: 1
rho: 0.7
semilla: 1
```
:::

## Propiedades

- **Regresión superconsistente.** El estimador de mínimos cuadrados de $\beta$ converge a una tasa $1/n$, más rápido que lo usual.
- **Representación de Granger.** Si dos series están cointegradas, admiten un modelo de corrección de errores.
- **No hay cointegración entre caminatas independientes.** Su diferencia es otra caminata.

:::figura[Sin cointegración, la diferencia de dos caminatas independientes es otra caminata: τ = -2.06 y no se rechaza la raíz unitaria.]{componente="ARMAGenerator"}
```yaml
modo: cointegracion
beta: 1
rho: 0.7
cointegradas: false
semilla: 1
```
:::

## Errores comunes

- **Regresar series con raíz unitaria sin probar cointegración.** Se obtienen $R^2$ altos y relaciones falsas.
- **Diferenciar series cointegradas y modelar solo las diferencias.** Se pierde la información del equilibrio.
- **Confundir correlación alta con cointegración.** Dos tendencias crecientes pueden correlacionar sin estar cointegradas.

:::figura[Con persistencia 0.97 la relación existe, pero en 200 meses la prueba da τ = -2.34 y no logra distinguirla de una raíz unitaria.]{componente="ARMAGenerator"}
```yaml
modo: cointegracion
beta: 1
rho: 0.97
semilla: 1
```
:::

## Conexiones

Combina dos [[caminata-aleatoria-como-serie-temporal|caminatas aleatorias]] en una combinación con [[estacionariedad-en-series-temporales]]. Se prueba con el [[metodo-de-engle-granger]] y la [[prueba-de-johansen]], y se modela con el [[modelo-de-correccion-de-errores-vectorial-vecm]].

## Formulario

:::formula[Relación de cointegración]
$$
u_t = y_t - \beta x_t \sim I(0)
$$

- $y_t$, $x_t$: series $I(1)$; $\beta$: coeficiente de cointegración; $u_t$: error de equilibrio.
:::
