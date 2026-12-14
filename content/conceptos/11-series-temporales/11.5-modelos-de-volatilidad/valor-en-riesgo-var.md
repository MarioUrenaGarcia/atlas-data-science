---
id: valor-en-riesgo-var
titulo: Valor en riesgo (VaR)
titulo_en: Value at risk
alias:
  - VaR
  - valor en riesgo
modulo: 11
submodulo: '11.5'
orden: 9
nivel: avanzado
prerrequisitos:
  - modelo-garch
  - cuantiles-cuartiles-deciles-y-percentiles
etiquetas:
  - riesgo
  - cuantiles
  - finanzas
  - regulación
resumen: >
  El valor en riesgo al nivel 99 % es la pérdida que solo se supera con probabilidad del 1 % en el horizonte elegido. Es un
  cuantil de la distribución de pérdidas, y con un modelo de volatilidad se adapta al riesgo del momento.
formula: '\mathrm{VaR}_\alpha = \inf\{\ell : P(L > \ell) \le 1 - \alpha\}'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: valor-en-riesgo
    posicion: 25
    volatilidad: 2
    nivel: 0.95
referencias:
  - clave: tsay
publicado: true
---

## Intuición

Un banco quiere un número que resuma el riesgo de su cartera de inversiones: ¿cuánto podría perder mañana en un mal día? El **valor en riesgo** responde con un cuantil. Un VaR de 2 millones al 99 % significa que, en 99 de cada 100 días, la pérdida no pasará de 2 millones; el día restante sí, sin decir por cuánto.

El cálculo necesita la distribución de las pérdidas de mañana. Con un modelo GARCH, la volatilidad pronosticada cambia día a día y el VaR también: crece en las crisis y se encoge en la calma. Con la volatilidad promedio de todo el historial, en cambio, el VaR sería el mismo en un día tranquilo que en uno de pánico.

## Definición

:::definicion[Valor en riesgo]
Sea $L$ la pérdida en un horizonte dado. El **VaR al nivel** $\alpha$ es el cuantil $\alpha$ de $L$:

$$
\mathrm{VaR}_\alpha = \inf\{\ell : P(L > \ell) \le 1 - \alpha\}.
$$

Si el rendimiento de mañana es $r_{t+1} = \mu_{t+1} + \sigma_{t+1}z$ con $z \sim \mathcal{N}(0, 1)$, y la posición vale $V$, aproximadamente

$$
\mathrm{VaR}_\alpha \approx V\,(-\mu_{t+1} + \sigma_{t+1}\,z_\alpha),
$$

con $z_\alpha$ el cuantil $\alpha$ de la normal estándar.
:::

:::nota[Qué significa cada símbolo]
- $L$: pérdida (positiva cuando se pierde dinero); $\alpha$: nivel de confianza, por ejemplo 0.99.
- $\mu_{t+1}$, $\sigma_{t+1}$: media y volatilidad condicionales pronosticadas.
- $z_\alpha$: cuantil de la normal estándar ($z_{0.99} = 2.326$, $z_{0.95} = 1.645$).
- $V$: valor de la posición.
:::

## Cómo usar la visualización

Los controles fijan el valor de la posición, la volatilidad diaria, el nivel de confianza y el horizonte; el encabezado y las lecturas dan el VaR normal a un día y a $h$ días con la regla de la raíz. Debajo, una prueba retrospectiva sobre 500 días de rendimientos GARCH: la línea punteada es el VaR con la volatilidad constante de los 250 días previos y la continua, el VaR con la volatilidad GARCH. Al reproducir, los días avanzan por tramos y se marcan y cuentan las violaciones de cada método frente a las esperadas.

Experimentos sugeridos: comparar el número de violaciones de los dos métodos en las rachas de volatilidad alta; cambiar el nivel de 95 % a 99 % y ver cómo se reducen las violaciones esperadas.

## Ejemplo

Posición de 10 millones de pesos, $\mu_{t+1} = 0$ y $\sigma_{t+1} = 1.5\,\%$ diario.

1. VaR al 99 % a un día: $10 \times 2.326 \times 0.015 = 0.349$ millones.
2. VaR al 95 %: $10 \times 1.645 \times 0.015 = 0.247$ millones.
3. A diez días, con rendimientos independientes: $0.349\sqrt{10} = 1.10$ millones.

:::figura[La posición del ejemplo, 10 millones con volatilidad de 1.5 %: VaR al 99 % de 0.349 millones a un día, 0.247 al 95 % y 1.10 a diez días.]{componente="TimeSeriesDecomposer"}
```yaml
modo: valor-en-riesgo
posicion: 10
volatilidad: 1.5
nivel: 0.99
horizonte: 10
```
:::

## Propiedades

- **Cuantil.** No informa cuánto se pierde más allá del umbral.
- **No subaditivo.** El VaR de un portafolio puede superar la suma de los VaR de sus partes.
- **Validación.** Se cuentan las violaciones y se comparan con $n(1 - \alpha)$ mediante pruebas de cobertura.

## Errores comunes

- **Leerlo como la pérdida máxima.** Es la pérdida que se supera con probabilidad $1 - \alpha$.
- **Suponer normalidad.** Subestima las pérdidas en las colas.
- **Escalar con $\sqrt{h}$ con volatilidad cambiante.** La regla supone rendimientos independientes y de varianza constante.

## Conexiones

Es un [[cuantiles-cuartiles-deciles-y-percentiles|cuantil]] de la distribución de pérdidas pronosticada con el [[modelo-garch]] o la [[volatilidad-estocastica]]; el [[deficit-esperado-expected-shortfall]] lo complementa midiendo la cola.

## Formulario

:::formula[Definición del VaR]
$$
\mathrm{VaR}_\alpha = \inf\{\ell : P(L > \ell) \le 1 - \alpha\}
$$

- $L$: pérdida; $\alpha$: nivel de confianza.
:::

:::formula[VaR normal]
$$
\mathrm{VaR}_\alpha \approx V(-\mu_{t+1} + \sigma_{t+1}z_\alpha)
$$

- $V$: valor de la posición; $z_\alpha$: cuantil normal.
:::
