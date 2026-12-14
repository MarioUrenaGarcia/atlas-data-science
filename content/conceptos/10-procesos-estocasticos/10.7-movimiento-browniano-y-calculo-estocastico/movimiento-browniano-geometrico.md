---
id: movimiento-browniano-geometrico
titulo: Movimiento browniano geométrico
titulo_en: Geometric Brownian motion
alias:
  - GBM
  - browniano exponencial
  - modelo lognormal de precios
modulo: 10
submodulo: '10.7'
orden: 6
nivel: avanzado
prerrequisitos:
  - movimiento-browniano-con-deriva
  - distribucion-lognormal
etiquetas:
  - movimiento browniano
  - finanzas
  - crecimiento multiplicativo
  - distribución lognormal
resumen: >
  Proceso positivo S_t = S_0 exp((μ - σ²/2)t + σW_t) cuyos rendimientos relativos son independientes y
  normales. Es el modelo básico de precios de activos y de crecimiento con ruido multiplicativo.
formula: 'dS_t = \mu S_t\, dt + \sigma S_t\, dW_t, \qquad S_t = S_0 \exp\!\Big(\big(\mu - \tfrac{\sigma^2}{2}\big)t + \sigma W_t\Big)'
visualizacion:
  componente: StochasticPaths
  parametros:
    proceso: browniano-geometrico
    valores:
      x0: 100
      mu: 0.08
      sigma: 0.2
    trayectorias: 60
    horizonte: 2
    pasos: 500
    corte: 0.5
referencias:
  - clave: oksendal
  - clave: tsay
  - clave: karlin-taylor
publicado: true
---

## Intuición

El precio de una acción no sube o baja una cantidad fija de pesos: sube o baja un porcentaje. Una variación del 1 % mueve 1 peso a una acción de 100 y 10 pesos a una de 1000. Por eso el ruido debe ser proporcional al precio, y el modelo natural es que el logaritmo del precio siga un movimiento browniano con deriva.

El resultado es un proceso siempre positivo, con distribución lognormal en cada tiempo. Tiene una peculiaridad que sorprende: su media crece a la tasa $\mu$, pero su mediana, el valor típico de una trayectoria, crece a la tasa más baja $\mu - \sigma^2/2$. La diferencia la producen unas pocas trayectorias que suben muchísimo y jalan el promedio. Con volatilidad alta, la media puede crecer mientras la mayoría de las trayectorias se hunde.

Esa corrección $\sigma^2/2$ es la primera aparición del lema de Itô: el logaritmo de un proceso con ruido no evoluciona como el logaritmo de su media.

## Definición

:::definicion[Movimiento browniano geométrico]
Con $S_0 > 0$, deriva $\mu$ y volatilidad $\sigma > 0$, el movimiento browniano geométrico es la solución de
$$
dS_t = \mu S_t\, dt + \sigma S_t\, dW_t,
$$
que, por el lema de Itô aplicado a $\log S_t$, es
$$
S_t = S_0 \exp\!\Big(\big(\mu - \tfrac{\sigma^2}{2}\big)t + \sigma W_t\Big).
$$
:::

Por tanto $\log S_t \sim \mathcal{N}\big(\log S_0 + (\mu - \sigma^2/2)t,\ \sigma^2 t\big)$, $\mathbb{E}[S_t] = S_0 e^{\mu t}$, la mediana es $S_0 e^{(\mu - \sigma^2/2)t}$ y $\operatorname{Var}(S_t) = S_0^2 e^{2\mu t}(e^{\sigma^2 t} - 1)$.

:::nota[Qué significa cada símbolo]
- $S_t$: valor del proceso, por ejemplo el precio, en el tiempo $t$.
- $S_0$: valor inicial.
- $\mu$: tasa de crecimiento de la media.
- $\sigma$: volatilidad de los rendimientos.
- $W_t$: movimiento browniano estándar.
- $\mu - \sigma^2/2$: tasa de crecimiento de la mediana y del logaritmo.
- $dS_t$: cambio infinitesimal del precio; $dS_t/S_t$ es el rendimiento instantáneo.
:::

## Cómo usar la visualización

Las trayectorias parten del mismo valor y se abren hacia arriba más que hacia abajo, porque el ruido es proporcional al nivel. En el corte se acumula el histograma de los valores, sesgado a la derecha, junto con la densidad lognormal. El panel compara la media y la varianza observadas con las teóricas.

Se controlan la deriva, la volatilidad, el número de trayectorias y el instante del corte.

Experimentos sugeridos:

- Con $\mu = 0.08$ y $\sigma = 0.2$, observa que el histograma en el corte es asimétrico, con cola larga a la derecha.
- Sube la volatilidad a 0.8 y observa que la mayoría de las trayectorias baja aunque la media teórica suba.
- Pon la volatilidad en su mínimo y observa que las trayectorias casi coinciden con la curva exponencial $S_0 e^{\mu t}$.

## Ejemplo

Una acción vale $S_0 = 100$ pesos, con $\mu = 0.08$ y $\sigma = 0.2$ anuales. Se analiza su precio en un año.

1. Media: $100\, e^{0.08} = 108.33$.
2. Mediana: $100\, e^{0.08 - 0.02} = 100\, e^{0.06} = 106.18$, menor que la media.
3. Probabilidad de terminar por debajo de 100: $P\big(0.06 + 0.2 Z < 0\big) = \Phi(-0.3) = 0.382$.
4. Intervalo central del 95 %: $100\, e^{0.06 \pm 1.96 \cdot 0.2}$, es decir, de 71.7 a 157.1 pesos, asimétrico alrededor de la mediana.
5. Desviación estándar: $100\, e^{0.08}\sqrt{e^{0.04} - 1} = 108.33 \cdot 0.2020 = 21.9$ pesos.

:::figura[El ejemplo de la acción con μ = 0.08 y σ = 0.2: en el corte de un año, la media observada se acerca a 108.3 y el histograma tiene cola larga a la derecha.]{componente="StochasticPaths"}
```yaml
proceso: browniano-geometrico
valores:
  x0: 100
  mu: 0.08
  sigma: 0.2
trayectorias: 120
horizonte: 1
pasos: 500
corte: 1
```
:::

## Propiedades

- **Positividad.** $S_t > 0$ para todo $t$.
- **Rendimientos independientes.** Los rendimientos logarítmicos $\log(S_t/S_s)$ sobre intervalos ajenos son independientes y normales.
- **Media y mediana.** La media crece a la tasa $\mu$ y la mediana a $\mu - \sigma^2/2$; su cociente es $e^{\sigma^2 t/2}$.
- **Comportamiento de largo plazo.** Si $\mu < \sigma^2/2$, casi toda trayectoria tiende a 0 aunque la media crezca; si $\mu > \sigma^2/2$, casi toda trayectoria tiende a infinito.
- **Martingala.** Con $\mu = 0$, $S_t$ es una martingala positiva, la versión continua del juego multiplicativo justo.

:::figura[Propiedad de media y mediana: con σ = 0.5 en 2 años, la media sube a 100 e^0.16 = 117 mientras la mediana baja a 100 e^(-0.09) = 91.]{componente="StochasticPaths"}
```yaml
proceso: browniano-geometrico
valores:
  x0: 100
  mu: 0.08
  sigma: 0.5
trayectorias: 120
horizonte: 2
pasos: 500
corte: 1
```
:::

## Errores comunes

- **Usar $\mu$ como tasa de crecimiento típica.** La tasa de una trayectoria típica es $\mu - \sigma^2/2$; con $\mu = 0.1$ y $\sigma = 0.8$ es $-0.22$, y casi todas las trayectorias se hunden.
- **Modelar precios con ruido aditivo.** Un movimiento browniano con deriva puede volverse negativo y su ruido no escala con el nivel.
- **Calcular la media del logaritmo como el logaritmo de la media.** $\mathbb{E}[\log S_t] = \log S_0 + (\mu - \sigma^2/2)t$, distinto de $\log \mathbb{E}[S_t] = \log S_0 + \mu t$, por la desigualdad de Jensen.

:::figura[Error común: con μ = 0.1 y σ = 0.8, la tasa típica μ - σ²/2 = -0.22 es negativa y la mayoría de las trayectorias termina por debajo de su valor inicial.]{componente="StochasticPaths"}
```yaml
proceso: browniano-geometrico
valores:
  x0: 100
  mu: 0.1
  sigma: 0.8
trayectorias: 80
horizonte: 4
pasos: 500
corte: 1
```
:::

## Conexiones

Es la exponencial del [[movimiento-browniano-con-deriva]] y en cada tiempo tiene [[distribucion-lognormal]]. La corrección $\sigma^2/2$ se obtiene con el [[lema-de-ito]] y la [[desigualdad-de-jensen]] explica que la media supere a la mediana. Con $\mu = 0$ es una [[martingala]] positiva que converge a cero, como en el [[teorema-de-convergencia-de-martingalas]]. Es el modelo de precios del [[modelo-de-black-scholes]] y uno de los pocos casos de [[ecuaciones-diferenciales-estocasticas]] con solución explícita.

## Formulario

:::formula[Ecuación diferencial estocástica]
$$
dS_t = \mu S_t\, dt + \sigma S_t\, dW_t
$$

- $S_t$: precio; $\mu$: deriva; $\sigma$: volatilidad.
- $dW_t$: incremento del movimiento browniano.
:::

:::formula[Solución]
$$
S_t = S_0 \exp\!\Big(\big(\mu - \tfrac{\sigma^2}{2}\big)t + \sigma W_t\Big)
$$

- $S_0$: valor inicial.
- $\mu - \sigma^2/2$: tasa de crecimiento del logaritmo.
:::

:::formula[Media, mediana y varianza]
$$
\mathbb{E}[S_t] = S_0 e^{\mu t}, \qquad \operatorname{mediana}(S_t) = S_0 e^{(\mu - \sigma^2/2)t}, \qquad \operatorname{Var}(S_t) = S_0^2 e^{2\mu t}\big(e^{\sigma^2 t} - 1\big)
$$

- $S_0$, $\mu$, $\sigma$: valor inicial, deriva y volatilidad.
- $t$: tiempo.
:::

:::formula[Probabilidad de terminar abajo del valor inicial]
$$
P(S_t < S_0) = \Phi\!\Big(-\frac{(\mu - \sigma^2/2)\sqrt{t}}{\sigma}\Big)
$$

- $\Phi$: función de distribución de la normal estándar.
- $\mu$, $\sigma$, $t$: deriva, volatilidad y tiempo.
:::
