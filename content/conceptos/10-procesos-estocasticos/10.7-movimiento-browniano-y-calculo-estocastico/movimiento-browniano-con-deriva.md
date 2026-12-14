---
id: movimiento-browniano-con-deriva
titulo: Movimiento browniano con deriva
titulo_en: Brownian motion with drift
alias:
  - browniano aritmético
  - proceso de Wiener con deriva
modulo: 10
submodulo: '10.7'
orden: 5
nivel: avanzado
prerrequisitos:
  - movimiento-browniano
etiquetas:
  - movimiento browniano
  - deriva
  - volatilidad
  - tendencia
resumen: >
  Proceso X_t = x_0 + μt + σW_t que combina una tendencia lineal con ruido browniano. Su media crece en
  línea recta y su desviación estándar como la raíz del tiempo.
formula: 'X_t = x_0 + \mu t + \sigma W_t \sim \mathcal{N}(x_0 + \mu t,\ \sigma^2 t)'
visualizacion:
  componente: StochasticPaths
  parametros:
    proceso: browniano
    valores:
      x0: 0
      mu: 1
      sigma: 1
    trayectorias: 60
    horizonte: 4
    pasos: 500
    corte: 0.5
referencias:
  - clave: karlin-taylor
  - clave: ross-procesos
publicado: true
---

## Intuición

El nivel de un embalse sube en promedio 1 centímetro por día por el caudal de los ríos, pero cada día llueve, se evapora agua o se abren compuertas de manera impredecible. El nivel es una tendencia recta más un ruido que se acumula. En pocos días el ruido domina y el nivel puede bajar; en muchos días la tendencia se impone.

El movimiento browniano con deriva captura esa competencia. La tendencia crece en proporción al tiempo, $\mu t$, y el ruido crece como la raíz del tiempo, $\sigma\sqrt{t}$. En tiempos cortos gana el ruido; en tiempos largos, la deriva. El cruce ocurre alrededor de $t = \sigma^2/\mu^2$, cuando las dos escalas son iguales.

Por eso dos procesos con la misma tendencia pueden verse muy distintos según su volatilidad, y por eso detectar una tendencia pequeña en datos ruidosos requiere observar durante mucho tiempo.

## Definición

:::definicion[Movimiento browniano con deriva]
Con $x_0 \in \mathbb{R}$, deriva $\mu \in \mathbb{R}$ y volatilidad $\sigma > 0$, el proceso
$$
X_t = x_0 + \mu t + \sigma W_t
$$
es un movimiento browniano con deriva. Equivale a la solución de la ecuación diferencial estocástica $dX_t = \mu\, dt + \sigma\, dW_t$ con $X_0 = x_0$.
:::

Sus marginales son $X_t \sim \mathcal{N}(x_0 + \mu t, \sigma^2 t)$, sus incrementos son independientes con $X_t - X_s \sim \mathcal{N}(\mu(t - s), \sigma^2(t - s))$ y su covarianza es $\operatorname{Cov}(X_s, X_t) = \sigma^2 \min(s, t)$.

:::nota[Qué significa cada símbolo]
- $X_t$: valor del proceso en el tiempo $t$.
- $x_0$: valor inicial.
- $\mu$: deriva, el cambio medio por unidad de tiempo.
- $\sigma$: volatilidad, la escala del ruido.
- $W_t$: movimiento browniano estándar.
- $dX_t$, $dt$, $dW_t$: incrementos infinitesimales del proceso, del tiempo y del ruido.
- $\mathcal{N}(m, v)$: normal con media $m$ y varianza $v$.
:::

## Cómo usar la visualización

Las trayectorias se generan de izquierda a derecha; la deriva las inclina y la volatilidad las dispersa. En el corte se acumula el histograma de los valores, con la densidad $\mathcal{N}(x_0 + \mu t, \sigma^2 t)$. El panel compara la media y la varianza observadas con las teóricas.

Se controlan la deriva, la volatilidad, el número de trayectorias y el instante del corte.

Experimentos sugeridos:

- Con $\mu = 1$ y $\sigma = 1$, mueve el corte y verifica que la media crece en línea recta y la varianza también, ambas iguales a $t$.
- Baja $\mu$ a 0.2 y observa que en el horizonte de 4 la tendencia apenas se distingue del ruido.
- Cambia el signo de la deriva y observa que el abanico se inclina hacia abajo.

## Ejemplo

El nivel de un embalse, en centímetros sobre su marca de referencia, sigue $X_t = 0 + t + 2.5\, W_t$ con $t$ en días.

1. Después de 4 días: media $1 \cdot 4 = 4$, desviación $2.5\sqrt{4} = 5$.
2. Probabilidad de que el nivel esté por debajo de la marca: $P(X_4 < 0) = \Phi(-4/5) = \Phi(-0.8) = 0.212$.
3. Después de 100 días: media 100, desviación 25; $P(X_{100} < 0) = \Phi(-4) = 0.00003$.
4. Tiempo en que deriva y ruido son comparables: $\sigma^2/\mu^2 = 6.25/1 = 6.25$ días.
5. Estimador de la deriva con $T$ días de datos: $\hat{\mu} = X_T/T$, con desviación $\sigma/\sqrt{T}$; con $T = 100$, $\hat\mu$ tiene desviación 0.25 cm por día.

:::figura[El ejemplo del embalse con deriva 1 y volatilidad 2.5 durante 8 días: en el corte del día 4 la media se acerca a 4 y la desviación a 5, y cerca de una de cada cinco trayectorias está bajo cero.]{componente="StochasticPaths"}
```yaml
proceso: browniano
valores:
  x0: 0
  mu: 1
  sigma: 2.5
trayectorias: 80
horizonte: 8
pasos: 500
corte: 0.5
```
:::

## Propiedades

- **Media lineal, dispersión como raíz.** $\mathbb{E}[X_t] = x_0 + \mu t$ y $\operatorname{sd}(X_t) = \sigma\sqrt{t}$.
- **Variación cuadrática.** $[X]_t = \sigma^2 t$: la deriva no la modifica, porque es una función suave del tiempo.
- **Martingala exponencial.** $\exp\big(-\tfrac{2\mu}{\sigma^2} X_t\big)$ es martingala, lo que da las probabilidades de salida por arriba o por abajo de un intervalo.
- **Primer paso.** Si $\mu > 0$, el tiempo para subir $a$ unidades tiene media $a/\mu$ y sigue una distribución gaussiana inversa.

:::figura[Propiedad de media lineal con deriva negativa: con μ = -0.5 y σ = 1, el abanico se inclina hacia abajo y la media en el corte sigue la recta -0.5 t.]{componente="StochasticPaths"}
```yaml
proceso: browniano
valores:
  x0: 2
  mu: -0.5
  sigma: 1
trayectorias: 60
horizonte: 6
pasos: 500
corte: 0.75
```
:::

## Errores comunes

- **Esperar que cada trayectoria siga la tendencia.** En horizontes cortos el ruido domina; con $\mu = 0.2$ y $\sigma = 1$, después de 4 unidades de tiempo la media es 0.8 y la desviación 2.
- **Estimar la deriva con datos muy finos pero cortos.** Observar más seguido no mejora $\hat\mu$; solo un horizonte más largo reduce su error, que es $\sigma/\sqrt{T}$.
- **Confundir este proceso con el movimiento browniano geométrico.** Aquí el ruido se suma y el proceso puede ser negativo; en el geométrico se multiplica y el proceso es siempre positivo.

:::figura[Error común: la tendencia no se ve en cada trayectoria. Con deriva 0.2 y volatilidad 1, después de 4 unidades de tiempo muchas trayectorias siguen por debajo de su valor inicial.]{componente="StochasticPaths"}
```yaml
proceso: browniano
valores:
  x0: 0
  mu: 0.2
  sigma: 1
trayectorias: 60
horizonte: 4
pasos: 500
corte: 1
```
:::

## Conexiones

Agrega una tendencia al [[movimiento-browniano]] sin cambiar su [[variacion-cuadratica]]. Su exponencial da el [[movimiento-browniano-geometrico]], y el tiempo que tarda en llegar a un nivel se estudia en el [[tiempo-de-primer-paso-del-movimiento-browniano]]. Es la versión continua de la [[caminata-simetrica-y-asimetrica|caminata asimétrica]], y la ecuación $dX_t = \mu\, dt + \sigma\, dW_t$ es el caso más simple de las [[ecuaciones-diferenciales-estocasticas]].

## Formulario

:::formula[Definición]
$$
X_t = x_0 + \mu t + \sigma W_t
$$

- $x_0$: valor inicial; $\mu$: deriva; $\sigma$: volatilidad.
- $W_t$: movimiento browniano estándar.
:::

:::formula[Marginales]
$$
X_t \sim \mathcal{N}(x_0 + \mu t,\ \sigma^2 t)
$$

- $x_0 + \mu t$: media en el tiempo $t$.
- $\sigma^2 t$: varianza en el tiempo $t$.
:::

:::formula[Escala de tiempo del cruce]
$$
t^{\ast} = \frac{\sigma^2}{\mu^2}
$$

- $t^{\ast}$: tiempo en que la deriva acumulada $\mu t$ iguala a la dispersión $\sigma\sqrt{t}$.
- $\mu \ne 0$: deriva; $\sigma$: volatilidad.
:::

:::formula[Error del estimador de la deriva]
$$
\hat\mu = \frac{X_T - x_0}{T}, \qquad \operatorname{sd}(\hat\mu) = \frac{\sigma}{\sqrt{T}}
$$

- $T$: horizonte de observación.
- $\hat\mu$: estimador de la deriva.
:::
