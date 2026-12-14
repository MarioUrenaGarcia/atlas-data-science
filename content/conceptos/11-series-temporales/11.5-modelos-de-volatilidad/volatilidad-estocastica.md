---
id: volatilidad-estocastica
titulo: Volatilidad estocástica
titulo_en: Stochastic volatility
alias:
  - modelo SV
  - volatilidad latente
modulo: 11
submodulo: '11.5'
orden: 8
nivel: avanzado
prerrequisitos:
  - modelo-garch
  - modelo-autorregresivo-ar-p
etiquetas:
  - volatilidad
  - variables latentes
  - finanzas
  - espacio de estados
resumen: >
  En el modelo de volatilidad estocástica, el logaritmo de la varianza sigue su propio proceso autorregresivo con un choque
  independiente; la volatilidad es una variable oculta que solo se infiere a partir de los rendimientos.
formula: 'r_t = e^{h_t/2}\,z_t,\qquad h_t = \mu + \phi(h_{t-1} - \mu) + \sigma_\eta\,\eta_t'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: volatilidad-estocastica
    phi: 0.97
    sigmaEta: 0.25
referencias:
  - clave: tsay
publicado: true
---

## Intuición

En un GARCH, la volatilidad de mañana queda determinada por completo por los datos de hoy: no hay ninguna sorpresa en ella. Parece demasiado rígido. El clima del mercado puede cambiar por noticias que todavía no se reflejan en los precios. El modelo de **volatilidad estocástica** le da a la volatilidad su propia aleatoriedad: el logaritmo de la varianza sigue un AR(1) con un choque independiente del de los rendimientos.

La volatilidad se vuelve así una variable oculta, como el estado de un modelo de espacio de estados: se observan los rendimientos y se infiere la volatilidad que los generó. Eso da un modelo más flexible y con colas más pesadas, pero su verosimilitud no tiene forma cerrada y se estima con filtros de partículas, aproximaciones o métodos bayesianos con cadenas de Markov.

## Definición

:::definicion[Modelo de volatilidad estocástica]
$$
r_t = e^{h_t/2}\,z_t, \qquad h_t = \mu + \phi(h_{t-1} - \mu) + \sigma_\eta\,\eta_t,
$$

con $z_t$ y $\eta_t$ normales estándar independientes, y $|\phi| < 1$ para estacionariedad. El logaritmo de la varianza $h_t$ tiene media $\mu$ y varianza $\sigma_\eta^2/(1 - \phi^2)$.
:::

:::nota[Qué significa cada símbolo]
- $r_t$: rendimiento; $h_t$: logaritmo de la varianza, no observado.
- $\mu$: nivel medio de $h_t$; $\phi$: persistencia; $\sigma_\eta$: volatilidad de la volatilidad.
- $z_t$, $\eta_t$: choques independientes.
:::

## Cómo usar la visualización

Se simulan 400 días de una log-varianza oculta $h_t$, un AR(1) con persistencia $\phi$ y choques de desviación $\sigma_\eta$, y los rendimientos que genera. Arriba aparecen los rendimientos por tramos; abajo, la volatilidad verdadera $e^{h_t/2}$ y la que estima un filtro de partículas solo a partir de los rendimientos, con su banda del 90 %. Las lecturas dan la varianza de $h_t$, la de los rendimientos, la curtosis teórica y muestral y en qué fracción de días la verdad cae dentro de la banda.

Experimentos sugeridos: con $\sigma_\eta = 0$, ver rendimientos con varianza constante; subirlo y observar colas más pesadas; comparar la estimación filtrada con la verdadera.

## Ejemplo

$\mu = 0$, $\phi = 0.95$ y $\sigma_\eta = 0.2$.

1. Varianza de $h_t$: $0.04/(1 - 0.9025) = 0.41$.
2. Varianza incondicional de $r_t$: $\mathbb{E}[e^{h_t}] = e^{\mu + 0.41/2} = e^{0.205} = 1.23$.
3. Curtosis de $r_t$: $3e^{0.41} = 4.52$, mayor que 3 aunque los dos choques son normales.

:::figura[El modelo del ejemplo con φ = 0.95 y σ_η = 0.2: varianza de h igual a 0.41, varianza de los rendimientos 1.23 y curtosis teórica 4.52.]{componente="TimeSeriesDecomposer"}
```yaml
modo: volatilidad-estocastica
phi: 0.95
sigmaEta: 0.2
```
:::

## Propiedades

- **Dos fuentes de ruido**, lo que da más flexibilidad que el GARCH.
- **Curtosis** $3\exp(\operatorname{Var}(h_t))$.
- **Forma de espacio de estados.** Con $\log r_t^2 = h_t + \log z_t^2$ se aproxima un modelo lineal.

## Errores comunes

- **Tratar $h_t$ como observable.** Solo se estima.
- **Estimar por máxima verosimilitud directa.** La verosimilitud requiere integrar sobre la trayectoria oculta.
- **Confundirlo con un GARCH con ruido.** En el GARCH la volatilidad es función determinista del pasado.

:::figura[Con σ_η = 0 la volatilidad es constante, igual a 1, y la curtosis teórica es 3: sin el segundo ruido el modelo pierde las colas pesadas.]{componente="TimeSeriesDecomposer"}
```yaml
modo: volatilidad-estocastica
phi: 0.95
sigmaEta: 0
```
:::

## Conexiones

Alternativa al [[modelo-garch]] con un [[modelo-autorregresivo-ar-p]] en el logaritmo de la varianza; se estima como un [[modelo-de-espacio-de-estados]] no lineal y modela la [[heterocedasticidad-condicional]].

## Formulario

:::formula[Modelo SV]
$$
r_t = e^{h_t/2}z_t, \qquad h_t = \mu + \phi(h_{t-1} - \mu) + \sigma_\eta\eta_t
$$

- $h_t$: log-varianza latente; $\phi$: persistencia; $\sigma_\eta$: volatilidad de la volatilidad.
:::

:::formula[Curtosis]
$$
\kappa = 3\exp\left(\frac{\sigma_\eta^2}{1 - \phi^2}\right)
$$

- Mayor que 3 si $\sigma_\eta > 0$.
:::
