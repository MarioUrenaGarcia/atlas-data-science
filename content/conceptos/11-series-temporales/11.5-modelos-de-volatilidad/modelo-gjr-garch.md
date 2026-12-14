---
id: modelo-gjr-garch
titulo: Modelo GJR-GARCH
titulo_en: GJR-GARCH model
alias:
  - GARCH con umbral
  - TGARCH
  - Glosten-Jagannathan-Runkle
modulo: 11
submodulo: '11.5'
orden: 7
nivel: avanzado
prerrequisitos:
  - modelo-garch
etiquetas:
  - volatilidad
  - asimetría
  - efecto apalancamiento
  - finanzas
resumen: >
  El GJR-GARCH agrega al GARCH un término que solo se activa con sorpresas negativas, de modo que las caídas elevan la
  varianza condicional más que las subidas.
formula: '\sigma_t^2 = \omega + (\alpha + \gamma\,\mathbf{1}\{a_{t-1} < 0\})\,a_{t-1}^2 + \beta\,\sigma_{t-1}^2'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: gjr-garch
    alpha: 0.05
    gamma: 0.15
    beta: 0.85
referencias:
  - clave: tsay
publicado: true
---

## Intuición

Glosten, Jagannathan y Runkle resolvieron la asimetría con una modificación mínima del GARCH: el cuadrado de la sorpresa de ayer entra con peso $\alpha$ si fue positiva y con peso $\alpha + \gamma$ si fue negativa. Es un interruptor: las malas noticias tienen un efecto extra sobre la volatilidad. Se mantiene la forma familiar del GARCH, así que sus parámetros se leen de la misma manera.

En índices accionarios, el término extra suele ser más importante que el ordinario: a veces $\alpha$ estimado es casi cero y toda la reacción a las sorpresas viene de las caídas. Ese resultado tiene una lectura económica: una caída del precio aumenta el apalancamiento de las empresas y la incertidumbre de los inversionistas, y ambos efectos elevan el riesgo percibido.

## Definición

:::definicion[Modelo GJR-GARCH(1,1)]
$$
\sigma_t^2 = \omega + \left(\alpha + \gamma\,\mathbf{1}\{a_{t-1} < 0\}\right)a_{t-1}^2 + \beta\,\sigma_{t-1}^2,
$$

con $\omega > 0$, $\alpha \ge 0$, $\alpha + \gamma \ge 0$ y $\beta \ge 0$. Si $z_t$ es simétrica, es estacionario en covarianza cuando $\alpha + \gamma/2 + \beta < 1$, con varianza incondicional $\omega/(1 - \alpha - \gamma/2 - \beta)$.
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{1}\{a_{t-1} < 0\}$: indicadora que vale 1 si la sorpresa fue negativa.
- $\gamma$: efecto adicional de las sorpresas negativas.
- $\omega$, $\alpha$, $\beta$: como en el GARCH.
:::

## Cómo usar la visualización

A la izquierda, la curva de impacto de noticias: la varianza de hoy como función del choque de ayer, con $\sigma_{t-1}^2 = 1$; es una parábola con la rama de los choques negativos más empinada. Los controles fijan $\alpha$, $\gamma$ y $\beta$. A la derecha, una serie simulada con su banda $\pm 2\sigma_t$, que aparece por tramos. Las lecturas dan la varianza tras choques de $-2$ y $+2$, la persistencia $\alpha + \gamma/2 + \beta$ y la varianza de largo plazo.

Experimentos sugeridos: con $\gamma = 0$, recuperar el GARCH simétrico; con $\gamma = 0.15$, comparar la varianza después de caídas y de subidas grandes; subir $\beta$ hasta que la persistencia llegue a 1.

## Ejemplo

$\omega = 0.02$, $\alpha = 0.03$, $\gamma = 0.10$, $\beta = 0.90$, $\sigma_{t-1}^2 = 1$.

1. $a_{t-1} = -2$: $\sigma_t^2 = 0.02 + 0.13 \times 4 + 0.90 = 1.44$.
2. $a_{t-1} = +2$: $\sigma_t^2 = 0.02 + 0.03 \times 4 + 0.90 = 1.04$.
3. Persistencia: $0.03 + 0.05 + 0.90 = 0.98$; varianza de largo plazo $0.02/0.02 = 1$.

:::figura[El GJR-GARCH del ejemplo: varianza 1.44 tras un choque de -2 y 1.04 tras uno de +2, con persistencia 0.98 y varianza de largo plazo 1.]{componente="TimeSeriesDecomposer"}
```yaml
modo: gjr-garch
alpha: 0.03
gamma: 0.1
beta: 0.9
```
:::

## Propiedades

- **Anida al GARCH** con $\gamma = 0$; una prueba de $\gamma = 0$ evalúa la asimetría.
- **Persistencia** $\alpha + \gamma/2 + \beta$ con innovaciones simétricas.
- **Curva de impacto** cuadrática con ramas distintas, a diferencia de la exponencial del EGARCH.

:::figura[Con γ = 0 las dos ramas son iguales y el modelo es un GARCH(1,1) simétrico.]{componente="TimeSeriesDecomposer"}
```yaml
modo: gjr-garch
alpha: 0.08
gamma: 0
beta: 0.9
```
:::

## Errores comunes

- **Usar $\alpha + \gamma + \beta$ como persistencia.** El término $\gamma$ solo actúa la mitad del tiempo en promedio.
- **Exigir $\alpha > 0$.** Basta que $\alpha + \gamma \ge 0$; a veces $\alpha$ estimado es casi cero.
- **Confundir la indicadora con el signo del rendimiento.** Se usa la innovación $a_{t-1}$, no el rendimiento bruto.

## Conexiones

Variante asimétrica del [[modelo-garch]], alternativa al [[modelo-egarch]] y útil para el [[valor-en-riesgo-var]] de portafolios accionarios.

## Formulario

:::formula[Varianza GJR-GARCH(1,1)]
$$
\sigma_t^2 = \omega + (\alpha + \gamma\,\mathbf{1}\{a_{t-1} < 0\})\,a_{t-1}^2 + \beta\,\sigma_{t-1}^2
$$

- $\gamma$: efecto extra de las sorpresas negativas.
:::

:::formula[Varianza incondicional]
$$
\bar{\sigma}^2 = \frac{\omega}{1 - \alpha - \gamma/2 - \beta}
$$

- Válida con innovaciones simétricas y persistencia menor que 1.
:::
