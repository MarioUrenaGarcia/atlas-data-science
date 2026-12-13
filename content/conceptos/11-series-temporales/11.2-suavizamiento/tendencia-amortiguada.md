---
id: tendencia-amortiguada
titulo: Tendencia amortiguada
titulo_en: Damped trend
alias:
  - Holt amortiguado
  - damped trend
modulo: 11
submodulo: '11.2'
orden: 8
nivel: intermedio
prerrequisitos:
  - metodo-de-holt
  - serie-geometrica
etiquetas:
  - suavizamiento
  - tendencia
  - pronóstico de largo plazo
  - amortiguamiento
resumen: >
  La tendencia amortiguada multiplica la pendiente por un factor phi menor que 1 en cada paso del pronóstico, de modo que la
  recta de Holt se curva hasta volverse plana. Suele pronosticar mejor a horizontes largos.
formula: '\hat{y}_{t+h \mid t} = \ell_t + (\phi + \phi^2 + \cdots + \phi^h)\,b_t'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: holt
    amortiguada: true
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Ninguna tendencia dura para siempre. Las ventas de un producto nuevo crecen rápido al principio y luego se estabilizan; la población de una ciudad crece cada vez más despacio. El método de Holt, en cambio, extiende la última pendiente en línea recta a cualquier horizonte, y a cinco años de distancia sus pronósticos suelen exagerar.

La **tendencia amortiguada** agrega un factor $\phi$ entre 0 y 1 que reduce la pendiente en cada paso hacia el futuro: el primer periodo se suma $\phi\,b$, el segundo $\phi^2 b$, el tercero $\phi^3 b$. Las sumas forman una serie geométrica que converge, así que el pronóstico se curva y termina en una meseta, a una distancia finita del nivel actual. Con $\phi = 1$ se recupera Holt; con $\phi$ cerca de 0.8, la meseta llega pronto. En competencias de pronóstico con miles de series, este método sencillo ha resultado difícil de superar.

## Definición

:::definicion[Tendencia amortiguada]
Con factor de amortiguamiento $0 < \phi \le 1$:

$$
\begin{aligned}
\ell_t &= \alpha\,y_t + (1 - \alpha)(\ell_{t-1} + \phi\,b_{t-1}), \\
b_t &= \beta\,(\ell_t - \ell_{t-1}) + (1 - \beta)\,\phi\,b_{t-1}, \\
\hat{y}_{t+h \mid t} &= \ell_t + (\phi + \phi^2 + \cdots + \phi^h)\,b_t.
\end{aligned}
$$

Cuando $h \to \infty$, el pronóstico tiende a $\ell_t + \dfrac{\phi}{1 - \phi}\,b_t$ si $\phi < 1$.
:::

:::nota[Qué significa cada símbolo]
- $\ell_t$: nivel; $b_t$: pendiente; $y_t$: dato.
- $\alpha$, $\beta$: parámetros de nivel y pendiente.
- $\phi$: factor de amortiguamiento.
- $h$: horizonte; $\hat{y}_{t+h \mid t}$: pronóstico.
:::

## Cómo usar la visualización

Es la visualización del método de Holt con el amortiguamiento activado: las suscripciones se recorren mes por mes y, al terminar, el pronóstico amortiguado se curva hacia la meseta $\ell_n + \phi b_n/(1 - \phi)$, marcada con una línea punteada, mientras la recta de Holt sin amortiguar se muestra para comparar. El control de $\phi$ va de 0.8 a 1; los de $\alpha$ y $\beta$ funcionan como en Holt. Las lecturas dan el pronóstico a 24 meses y la meseta.

Experimentos sugeridos: bajar $\phi$ de 1 a 0.9 y ver cómo el pronóstico se acerca a la meseta; con $\phi = 0.98$, observar que la curva es casi recta en los primeros meses.

## Ejemplo

Con $\ell_t = 200$, $b_t = 10$ y $\phi = 0.9$:

1. $h = 1$: $200 + 0.9 \times 10 = 209$.
2. $h = 2$: $200 + (0.9 + 0.81) \times 10 = 217.1$.
3. $h = 5$: $200 + (0.9 + 0.81 + 0.729 + 0.6561 + 0.5905) \times 10 = 200 + 36.9 = 236.9$.
4. Meseta: $200 + \frac{0.9}{0.1} \times 10 = 290$. Holt sin amortiguar daría 250 a cinco pasos y crecería sin límite.

:::figura[Una serie que llega a nivel 200 con pendiente 10, con φ = 0.9: pronósticos de 209, 217.1 y 236.9 a uno, dos y cinco pasos, meseta en 290 y, sin amortiguar, 250 a cinco pasos.]{componente="ForecastViz"}
```yaml
modo: holt
amortiguada: true
phi: 0.9
datos: [180, 190, 200]
alpha: 1
beta: 1
nivelInicial: 170
pendienteInicial: 10
```
:::

:::figura[Con φ = 0.98 el pronóstico amortiguado casi coincide con la recta de Holt en los primeros meses y apenas se separa al final de los dos años.]{componente="ForecastViz"}
```yaml
modo: holt
amortiguada: true
phi: 0.98
```
:::

## Propiedades

- **Suma geométrica.** $\phi + \cdots + \phi^h = \phi\,(1 - \phi^h)/(1 - \phi)$.
- **Casos límite.** $\phi = 1$ es Holt; $\phi \to 0$ se acerca al suavizamiento simple.
- **Equivalencia ARIMA.** Corresponde a un ARIMA(1,1,2) con coeficiente autorregresivo $\phi$.

## Errores comunes

- **Fijar $\phi$ muy bajo sin estimarlo.** Con $\phi < 0.8$ la tendencia casi desaparece desde el primer paso.
- **Pensar que amortiguar cambia el ajuste histórico poco.** También cambia las ecuaciones de nivel y pendiente.
- **Usarlo para series que sí crecen exponencialmente.** Para ellas conviene modelar el logaritmo.

:::figura[Con φ = 0.8 el pronóstico se aplana casi de inmediato y queda muy cerca del último nivel: la tendencia prácticamente desaparece.]{componente="ForecastViz"}
```yaml
modo: holt
amortiguada: true
phi: 0.8
```
:::

## Conexiones

Corrige el [[metodo-de-holt]] con una [[serie-geometrica]] de factores, se combina con estacionalidad en el [[metodo-de-holt-winters-aditivo-y-multiplicativo]] y aparece como la tendencia "Ad" en los [[modelos-ets-error-tendencia-estacionalidad]].

## Formulario

:::formula[Pronóstico amortiguado]
$$
\hat{y}_{t+h \mid t} = \ell_t + \frac{\phi\,(1 - \phi^h)}{1 - \phi}\,b_t
$$

- $\phi$: amortiguamiento; $h$: horizonte; $\ell_t$, $b_t$: nivel y pendiente.
:::

:::formula[Meseta]
$$
\lim_{h \to \infty} \hat{y}_{t+h \mid t} = \ell_t + \frac{\phi}{1 - \phi}\,b_t
$$

- Válida para $\phi < 1$.
:::
