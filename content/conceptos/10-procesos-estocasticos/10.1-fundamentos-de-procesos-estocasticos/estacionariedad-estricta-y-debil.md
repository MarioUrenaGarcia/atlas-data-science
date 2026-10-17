---
id: estacionariedad-estricta-y-debil
titulo: Estacionariedad estricta y débil
titulo_en: Strict and weak stationarity
alias:
  - estacionariedad en sentido amplio
  - estacionariedad de segundo orden
  - estacionariedad en covarianza
modulo: 10
submodulo: '10.1'
orden: 7
nivel: intermedio
prerrequisitos:
  - distribuciones-finito-dimensionales
  - varianza
etiquetas:
  - estacionariedad
  - autocovarianza
  - invarianza en el tiempo
  - series de tiempo
resumen: >
  Un proceso es estrictamente estacionario si sus leyes conjuntas no cambian al desplazar el tiempo,
  y débilmente estacionario si su media es constante y su covarianza solo depende del desfase.
formula: '(X_{t_1 + h}, \dots, X_{t_k + h}) \overset{d}{=} (X_{t_1}, \dots, X_{t_k}); \quad \mathbb{E}[X_t] = \mu,\ \operatorname{Cov}(X_t, X_{t+h}) = \gamma(h)'
visualizacion:
  componente: ProcessFoundations
  parametros:
    modo: estacionariedad
    proceso: ar1-estacionario
    trayectorias: 200
    pasos: 40
    s: 5
    t: 30
referencias:
  - clave: brockwell-davis
  - clave: shumway-stoffer
publicado: true
---

## Intuición

La demanda diaria de agua de una ciudad sube y baja de un día a otro, pero si no hay tendencia ni temporada, el comportamiento de la serie en marzo se parece estadísticamente al de octubre: el mismo nivel promedio, la misma variabilidad y la misma forma de depender de los días anteriores. Una serie así es estacionaria.

La estacionariedad no significa que el proceso esté quieto, sino que sus reglas probabilísticas no cambian con el tiempo. Si se tomara una ventana de observaciones y se moviera a otra fecha, no habría forma de saber, con probabilidades, en qué fecha se tomó.

Hay dos versiones. La estricta exige que todas las leyes conjuntas sean invariantes al desplazar el tiempo. La débil solo pide que la media sea constante y que la covarianza entre dos instantes dependa únicamente de qué tan separados están. La versión débil es la que se puede verificar con datos y la que usan los modelos de series de tiempo; la estricta es la que garantiza que cualquier característica de la ley se repite.

## Definición

:::definicion[Estacionariedad estricta]
Un proceso $\{X_t\}$ es estrictamente estacionario si para todo $k$, todos los instantes $t_1, \dots, t_k$ y todo desplazamiento $h$,
$$
(X_{t_1 + h}, \dots, X_{t_k + h}) \overset{d}{=} (X_{t_1}, \dots, X_{t_k}).
$$
:::

:::definicion[Estacionariedad débil]
Un proceso con $\mathbb{E}[X_t^2] < \infty$ es débilmente estacionario si
$$
\mathbb{E}[X_t] = \mu \quad \text{y} \quad \operatorname{Cov}(X_t, X_{t+h}) = \gamma(h)
$$
no dependen de $t$. La función $\gamma$ se llama función de autocovarianza; en particular $\operatorname{Var}(X_t) = \gamma(0)$ es constante.
:::

Si un proceso es estrictamente estacionario y tiene segundo momento finito, es débilmente estacionario. Para procesos gaussianos ambas nociones coinciden, porque la ley conjunta queda fijada por la media y la covarianza.

:::nota[Qué significa cada símbolo]
- $X_t$: valor del proceso en el instante $t$.
- $t_1, \dots, t_k$: instantes cualesquiera.
- $h$: desplazamiento o desfase en el tiempo.
- $\overset{d}{=}$: igualdad en distribución.
- $\mu$: media constante del proceso.
- $\gamma(h)$: autocovarianza a desfase $h$.
- $\gamma(0)$: varianza constante.
- $\mathbb{E}[X_t^2] < \infty$: segundo momento finito, necesario para hablar de covarianzas.
:::

## Cómo usar la visualización

Se dibujan muchas trayectorias de un proceso una tras otra, con la banda exacta de media más y menos dos desviaciones estándar en cada instante. Dos líneas verticales marcan los instantes $s$ y $t$; debajo, los histogramas de los valores en esos instantes con su densidad exacta. Las lecturas comparan media y varianza observadas en $s$ y en $t$.

El selector cambia el proceso: AR(1) estacionario, AR(1) iniciado en 4, caminata gaussiana, normales y uniformes alternadas, y coseno con fase aleatoria.

Experimentos sugeridos:

- Con el AR(1) estacionario, mueve $s$ y $t$ y observa que la banda es plana y los dos histogramas coinciden.
- Elige la caminata gaussiana y observa que la banda se abre: la varianza crece con $t$.
- Elige las normales y uniformes alternadas con $s = 4$ y $t = 5$: medias y varianzas coinciden, pero los histogramas tienen formas distintas.

## Ejemplo

La demanda diaria de agua de un municipio, en desviaciones respecto a su promedio y en millones de litros, se modela con $X_t = 0.8\,X_{t-1} + \varepsilon_t$, con $\varepsilon_t \sim \mathcal{N}(0, 0.36)$ independientes, y $X_0$ con la ley estacionaria.

1. Media: si $\mathbb{E}[X_t] = \mu$ para todo $t$, entonces $\mu = 0.8\mu$, de donde $\mu = 0$.
2. Varianza: $\gamma(0) = 0.8^2 \gamma(0) + 0.36$, así que $\gamma(0) = 0.36 / (1 - 0.64) = 1$.
3. Autocovarianza: multiplicando por $X_{t-h}$ y tomando esperanzas, $\gamma(h) = 0.8\,\gamma(h-1)$, de modo que $\gamma(h) = 0.8^h$. Por ejemplo $\gamma(1) = 0.8$ y $\gamma(5) = 0.328$.
4. La media 0 y la covarianza $0.8^{|h|}$ no dependen de $t$: el proceso es débilmente estacionario, y como es gaussiano, también estrictamente estacionario.
5. Si en cambio el primer día se fija $X_0 = 4$, la media es $\mathbb{E}[X_t] = 4 \cdot 0.8^t$: vale 3.2 el día 1 y 0.005 el día 30. No es estacionario, aunque se acerca a la ley estacionaria con el tiempo.

:::figura[El ejemplo del agua: AR(1) con coeficiente 0.8 iniciado en su ley estacionaria; banda plana y la misma distribución en s = 5 y en t = 30.]{componente="ProcessFoundations"}
```yaml
modo: estacionariedad
proceso: ar1-estacionario
trayectorias: 300
pasos: 40
s: 5
t: 30
```
:::

:::figura[El ejemplo del agua iniciado en X₀ = 4: la media decae como 4 · 0.8ᵗ y el proceso solo es estacionario en el límite.]{componente="ProcessFoundations"}
```yaml
modo: estacionariedad
proceso: ar1-desde-lejos
trayectorias: 200
pasos: 40
s: 2
t: 30
```
:::

## Propiedades

- **Estricta y momentos finitos implican débil.** La implicación contraria es falsa en general.
- **Gaussianos.** Un proceso gaussiano débilmente estacionario es estrictamente estacionario.
- **Autocovarianza.** $\gamma(h) = \gamma(-h)$, $|\gamma(h)| \le \gamma(0)$, y $\gamma$ es semidefinida positiva.
- **Transformaciones.** Si $\{X_t\}$ es estrictamente estacionario, $\{g(X_t)\}$ también lo es para cualquier función medible $g$; con la estacionariedad débil esto no siempre se cumple.
- **Procesos con varianza creciente no son estacionarios.** Una caminata aleatoria tiene $\operatorname{Var}(X_t)$ proporcional a $t$.

:::figura[Propiedad: el coseno con fase aleatoria es estrictamente estacionario aunque cada trayectoria sea una onda determinista.]{componente="ProcessFoundations"}
```yaml
modo: estacionariedad
proceso: fase-aleatoria
trayectorias: 150
pasos: 40
s: 3
t: 20
```
:::

:::figura[Propiedad de varianza creciente: la caminata gaussiana no es estacionaria; la banda se abre como √t.]{componente="ProcessFoundations"}
```yaml
modo: estacionariedad
proceso: caminata-gaussiana
trayectorias: 200
pasos: 40
s: 5
t: 35
```
:::

## Errores comunes

- **Creer que débil implica estricta.** Valores independientes que alternan entre una normal estándar y una uniforme en $[-\sqrt3, \sqrt3]$ tienen media 0, varianza 1 y covarianza 0 fuera del desfase cero, así que son débilmente estacionarios; pero la ley de $X_t$ cambia de un instante al siguiente.
- **Confundir estacionario con constante.** Las trayectorias de un proceso estacionario fluctúan; lo que no cambia es la ley.
- **Diagnosticar estacionariedad con una sola trayectoria corta.** Una tendencia aparente en una ventana puede ser solo fluctuación, y una serie con cambio de régimen puede verse estable en un tramo.

:::figura[Error común: normales y uniformes alternadas. En s = 4 y t = 5 coinciden media y varianza, pero el histograma de t es plano y el de s tiene forma de campana.]{componente="ProcessFoundations"}
```yaml
modo: estacionariedad
proceso: alternante
trayectorias: 400
pasos: 30
s: 4
t: 5
```
:::

## Conexiones

Es una condición sobre las [[distribuciones-finito-dimensionales]] del proceso. La versión débil solo involucra la [[esperanza-matematica]] y la [[varianza]], y en los procesos gaussianos, cuyas leyes conjuntas son de tipo [[distribucion-normal-multivariada]], las dos versiones coinciden. Los procesos con incrementos estacionarios, como el movimiento browniano, no son estacionarios ellos mismos. La [[distribucion-uniforme-continua]] y la [[distribucion-normal]] aparecen en el contraejemplo de estacionariedad débil sin estricta.

## Formulario

:::formula[Estacionariedad estricta]
$$
(X_{t_1 + h}, \dots, X_{t_k + h}) \overset{d}{=} (X_{t_1}, \dots, X_{t_k})
$$

- $X_t$: valor del proceso en el instante $t$.
- $t_1, \dots, t_k$: instantes cualesquiera.
- $k$: número de instantes.
- $h$: desplazamiento en el tiempo.
- $\overset{d}{=}$: igualdad en distribución.
:::

:::formula[Estacionariedad débil]
$$
\mathbb{E}[X_t] = \mu, \qquad \operatorname{Cov}(X_t, X_{t+h}) = \gamma(h)
$$

- $\mathbb{E}$: esperanza; $\operatorname{Cov}$: covarianza.
- $X_t$, $X_{t+h}$: valores en dos instantes separados por $h$.
- $\mu$: media constante.
- $\gamma(h)$: autocovarianza, que solo depende del desfase $h$.
:::

:::formula[Varianza estacionaria del AR(1)]
$$
\gamma(0) = \frac{\sigma^2}{1 - \phi^2}
$$

- $\gamma(0)$: varianza de cada $X_t$.
- $\phi$: coeficiente autorregresivo, con $|\phi| < 1$.
- $\sigma^2$: varianza del ruido $\varepsilon_t$.
:::

:::formula[Autocovarianza del AR(1)]
$$
\gamma(h) = \phi^{|h|}\,\gamma(0)
$$

- $\gamma(h)$: covarianza entre valores separados por $h$.
- $\phi$: coeficiente autorregresivo.
- $|h|$: valor absoluto del desfase.
- $\gamma(0)$: varianza.
:::

:::formula[Media del AR(1) iniciado en un valor fijo]
$$
\mathbb{E}[X_t] = \phi^t x_0
$$

- $X_t$: valor en el instante $t$.
- $\phi$: coeficiente autorregresivo.
- $t$: instante.
- $x_0$: valor inicial.
:::
