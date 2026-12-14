---
id: proceso-de-ornstein-uhlenbeck
titulo: Proceso de Ornstein-Uhlenbeck
titulo_en: Ornstein-Uhlenbeck process
alias:
  - proceso OU
  - reversión a la media
  - modelo de Vasicek
modulo: 10
submodulo: '10.7'
orden: 14
nivel: avanzado
prerrequisitos:
  - ecuaciones-diferenciales-estocasticas
etiquetas:
  - procesos gaussianos
  - reversión a la media
  - ecuaciones diferenciales estocásticas
  - proceso estacionario
resumen: >
  Proceso dX = θ(μ - X)dt + σ dW que regresa a su media de largo plazo con velocidad θ. Es gaussiano, de
  Markov y estacionario, con autocorrelación exponencial.
formula: 'dX_t = \theta(\mu - X_t)\, dt + \sigma\, dW_t, \qquad X_t \sim \mathcal{N}\Big(\mu + (x_0 - \mu)e^{-\theta t},\ \frac{\sigma^2}{2\theta}\big(1 - e^{-2\theta t}\big)\Big)'
visualizacion:
  componente: StochasticPaths
  parametros:
    proceso: ornstein-uhlenbeck
    valores:
      x0: 3
      theta: 1
      mu: 0
      sigma: 1
    trayectorias: 200
    horizonte: 5
    pasos: 500
    corte: 0.6
referencias:
  - clave: karlin-taylor
  - clave: oksendal
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Un resorte unido a una partícula la jala hacia su posición de equilibrio con una fuerza proporcional a la distancia, mientras las moléculas del medio la golpean al azar. Lejos del equilibrio domina el resorte y la partícula regresa rápido; cerca del equilibrio dominan los golpes y la partícula fluctúa. El resultado es un movimiento que nunca se aleja indefinidamente, a diferencia del movimiento browniano.

El proceso de Ornstein-Uhlenbeck es el modelo matemático de esa situación. Su deriva $\theta(\mu - X)$ apunta siempre hacia la media $\mu$, con más fuerza cuanto más lejos esté el proceso. A largo plazo alcanza un equilibrio estadístico: una distribución normal fija, con varianza $\sigma^2/(2\theta)$, que equilibra el ruido que dispersa con la deriva que concentra.

Se usa para tasas de interés (modelo de Vasicek), diferenciales de precios que tienden a cerrarse, temperaturas alrededor de su promedio estacional y velocidades de partículas. En tiempo discreto, muestreado cada $\Delta$, es un proceso autorregresivo AR(1) con coeficiente $e^{-\theta \Delta}$.

## Definición

:::definicion[Proceso de Ornstein-Uhlenbeck]
Con velocidad de reversión $\theta > 0$, media de largo plazo $\mu$ y volatilidad $\sigma > 0$, es la solución de
$$
dX_t = \theta(\mu - X_t)\, dt + \sigma\, dW_t, \qquad X_0 = x_0,
$$
que, por el lema de Itô aplicado a $e^{\theta t} X_t$, es
$$
X_t = \mu + (x_0 - \mu)e^{-\theta t} + \sigma \int_0^t e^{-\theta(t - s)}\, dW_s.
$$
:::

Por tanto $X_t$ es normal con media $\mu + (x_0 - \mu)e^{-\theta t}$ y varianza $\frac{\sigma^2}{2\theta}(1 - e^{-2\theta t})$. Su ley estacionaria es $\mathcal{N}(\mu, \sigma^2/(2\theta))$ y, en estado estacionario, $\operatorname{Cov}(X_t, X_{t+h}) = \frac{\sigma^2}{2\theta} e^{-\theta |h|}$.

:::nota[Qué significa cada símbolo]
- $X_t$: valor del proceso en el tiempo $t$.
- $\theta$: velocidad de reversión a la media; $1/\theta$ es el tiempo característico.
- $\mu$: media de largo plazo.
- $\sigma$: volatilidad del ruido.
- $x_0$: valor inicial.
- $W_t$: movimiento browniano.
- $h$: separación entre dos tiempos.
:::

## Cómo usar la visualización

Las trayectorias parten de $x_0 = 3$ y caen hacia la media 0 mientras se dispersan; después fluctúan en una franja de ancho fijo. En el corte se acumula el histograma de los valores con la densidad normal exacta. El panel compara la media y la varianza observadas con las teóricas.

Se controlan la velocidad de reversión, la media de largo plazo, la volatilidad, el número de trayectorias y el instante del corte.

Experimentos sugeridos:

- Mueve el corte al final y verifica que la varianza se acerca a $\sigma^2/(2\theta) = 0.5$.
- Sube $\theta$ a 4 y observa que las trayectorias regresan a la media en una cuarta parte del tiempo y la franja se angosta.
- Baja $\theta$ a 0.1 y observa que el proceso se parece a un movimiento browniano en el horizonte mostrado.

## Ejemplo

La tasa de interés de corto plazo, en puntos porcentuales, sigue el modelo de Vasicek $dr_t = 0.5(4 - r_t)\, dt + 0.8\, dW_t$ con $r_0 = 6$ y $t$ en años.

1. Media en $t = 2$: $4 + (6 - 4)e^{-1} = 4.74$.
2. Varianza en $t = 2$: $\frac{0.64}{1}(1 - e^{-2}) = 0.553$, desviación 0.74.
3. Ley estacionaria: $\mathcal{N}(4, 0.64)$, desviación 0.8.
4. Probabilidad estacionaria de tasa negativa: $\Phi(-4/0.8) = \Phi(-5) = 3 \times 10^{-7}$; pequeña pero positiva, una limitación del modelo.
5. Autocorrelación estacionaria a un año: $e^{-0.5} = 0.61$; el tiempo característico es $1/\theta = 2$ años.

:::figura[El ejemplo de Vasicek con θ = 0.5, media 4 y σ = 0.8 desde 6: en el corte de 2 años la media se acerca a 4.74 y la varianza a 0.55.]{componente="StochasticPaths"}
```yaml
proceso: ornstein-uhlenbeck
valores:
  x0: 6
  theta: 0.5
  mu: 4
  sigma: 0.8
trayectorias: 200
horizonte: 8
pasos: 500
corte: 0.25
```
:::

## Propiedades

- **Gaussiano y de Markov.** Es el único proceso estacionario, gaussiano y de Markov, salvo transformaciones lineales y de tiempo.
- **Reversión exponencial.** La media se acerca a $\mu$ como $e^{-\theta t}$; la vida media de una desviación es $\log 2/\theta$.
- **Autocorrelación exponencial.** $\rho(h) = e^{-\theta |h|}$ en estado estacionario.
- **AR(1) al muestrear.** $X_{t + \Delta} = \mu + e^{-\theta\Delta}(X_t - \mu) + \varepsilon$, con $\varepsilon \sim \mathcal{N}\big(0, \frac{\sigma^2}{2\theta}(1 - e^{-2\theta\Delta})\big)$.

:::figura[Propiedad de reversión exponencial con θ = 4: las trayectorias regresan a la media en un cuarto de unidad de tiempo y la franja estacionaria tiene varianza σ²/(2θ) = 0.125.]{componente="StochasticPaths"}
```yaml
proceso: ornstein-uhlenbeck
valores:
  x0: 2
  theta: 4
  mu: 0
  sigma: 1
trayectorias: 200
horizonte: 3
pasos: 500
corte: 0.8
```
:::

## Errores comunes

- **Confundir la volatilidad con la desviación estacionaria.** La desviación de largo plazo es $\sigma/\sqrt{2\theta}$, no $\sigma$.
- **Tratarlo como movimiento browniano en horizontes largos.** Su varianza se estabiliza; la del movimiento browniano crece sin límite.
- **Usarlo para cantidades que deben ser positivas.** Puede volverse negativo; para tasas de interés positivas se usa el proceso de Cox-Ingersoll-Ross.

:::figura[Error común: tratarlo como browniano. Con θ = 0.1 el proceso apenas regresa en el horizonte de 5 y su varianza sigue creciendo, como la de un movimiento browniano.]{componente="StochasticPaths"}
```yaml
proceso: ornstein-uhlenbeck
valores:
  x0: 0
  theta: 0.1
  mu: 0
  sigma: 1
trayectorias: 200
horizonte: 5
pasos: 500
corte: 1
```
:::

## Conexiones

Es una de las [[ecuaciones-diferenciales-estocasticas]] con solución explícita, se resuelve con el [[lema-de-ito]] y tiene [[estacionariedad-estricta-y-debil|estacionariedad]] gaussiana. Muestreado en tiempo discreto es un [[modelo-autorregresivo-ar-p|proceso autorregresivo]] de orden 1. Su densidad cumple la [[ecuacion-de-fokker-planck]] y el [[proceso-de-cox-ingersoll-ross]] es su análogo positivo.

## Formulario

:::formula[Ecuación]
$$
dX_t = \theta(\mu - X_t)\, dt + \sigma\, dW_t
$$

- $\theta$: velocidad de reversión; $\mu$: media de largo plazo; $\sigma$: volatilidad.
:::

:::formula[Media y varianza]
$$
\mathbb{E}[X_t] = \mu + (x_0 - \mu)e^{-\theta t}, \qquad \operatorname{Var}(X_t) = \frac{\sigma^2}{2\theta}\big(1 - e^{-2\theta t}\big)
$$

- $x_0$: valor inicial; $t$: tiempo.
:::

:::formula[Ley estacionaria y autocovarianza]
$$
X_\infty \sim \mathcal{N}\Big(\mu, \frac{\sigma^2}{2\theta}\Big), \qquad \operatorname{Cov}(X_t, X_{t+h}) = \frac{\sigma^2}{2\theta} e^{-\theta |h|}
$$

- $h$: separación entre tiempos, en estado estacionario.
:::

:::formula[Discretización exacta]
$$
X_{t+\Delta} = \mu + e^{-\theta\Delta}(X_t - \mu) + \varepsilon, \qquad \varepsilon \sim \mathcal{N}\Big(0, \frac{\sigma^2}{2\theta}\big(1 - e^{-2\theta\Delta}\big)\Big)
$$

- $\Delta$: intervalo de muestreo; $e^{-\theta\Delta}$: coeficiente autorregresivo.
:::
