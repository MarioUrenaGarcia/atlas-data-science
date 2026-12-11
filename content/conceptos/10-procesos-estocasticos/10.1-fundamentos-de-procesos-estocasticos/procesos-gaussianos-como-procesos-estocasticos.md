---
id: procesos-gaussianos-como-procesos-estocasticos
titulo: Procesos gaussianos como procesos estocásticos
titulo_en: Gaussian processes as stochastic processes
alias:
  - proceso gaussiano
  - función de covarianza
  - núcleo de covarianza
modulo: 10
submodulo: '10.1'
orden: 9
nivel: intermedio
prerrequisitos:
  - distribuciones-finito-dimensionales
etiquetas:
  - procesos gaussianos
  - covarianza
  - núcleos
  - normal multivariada
resumen: >
  Proceso cuyas leyes finito-dimensionales son todas normales multivariadas. Queda determinado por
  su media μ(t) y su covarianza K(s, t), que fija la suavidad y la memoria de las trayectorias.
formula: '(X_{t_1}, \dots, X_{t_k}) \sim \mathcal{N}\big(\boldsymbol{\mu}, \mathbf{K}\big), \quad \mu_i = \mu(t_i),\ K_{ij} = K(t_i, t_j)'
visualizacion:
  componente: ProcessFoundations
  parametros:
    modo: gaussiano
    nucleo: cuadratico-exponencial
    escala: 0.2
    muestras: 8
    s: 0.3
    t: 0.5
referencias:
  - clave: murphy
  - clave: karlin-taylor
publicado: true
---

## Intuición

Para describir una curva desconocida, como la temperatura a lo largo de un día en una estación meteorológica, se puede pensar en ella como una variable aleatoria cuyo valor es la curva completa. Un proceso gaussiano es la forma más sencilla de poner probabilidades sobre curvas: cualquier colección finita de puntos de la curva tiene una distribución normal multivariada.

Con eso, todo lo que importa se resume en dos funciones. La media $\mu(t)$ dice alrededor de qué valor se espera la curva en cada instante. La covarianza $K(s, t)$ dice cuánto se mueven juntos los valores en dos instantes. Si $K(s, t)$ es alta cuando $s$ y $t$ están cerca y baja cuando están lejos, la curva es suave en escalas cortas y olvida su pasado en escalas largas. Si $K$ decae muy rápido, la curva es áspera. Si $K$ es periódica, la curva se repite.

Elegir la covarianza es, en la práctica, elegir qué tipo de curvas se consideran plausibles. Por eso los procesos gaussianos se usan tanto para modelar fenómenos físicos (el browniano es uno de ellos) como para hacer regresión no paramétrica en aprendizaje automático.

## Definición

:::definicion[Proceso gaussiano]
Un proceso real $\{X_t\}_{t \in T}$ es gaussiano si para todo $k$ y todos los instantes $t_1, \dots, t_k \in T$ el vector $(X_{t_1}, \dots, X_{t_k})$ tiene distribución normal multivariada.
:::

Su ley queda determinada por la función de media y la función de covarianza
$$
\mu(t) = \mathbb{E}[X_t], \qquad K(s, t) = \operatorname{Cov}(X_s, X_t),
$$
porque para cada colección de instantes
$$
(X_{t_1}, \dots, X_{t_k}) \sim \mathcal{N}(\boldsymbol{\mu}, \mathbf{K}), \qquad \mu_i = \mu(t_i), \quad K_{ij} = K(t_i, t_j).
$$
Recíprocamente, para toda $\mu$ y toda $K$ simétrica y semidefinida positiva (cada matriz $\mathbf{K}$ formada así lo es) existe un proceso gaussiano con esas funciones; las leyes así definidas son consistentes porque las marginales de una normal multivariada son normales con las coordenadas correspondientes.

:::nota[Qué significa cada símbolo]
- $X_t$: valor del proceso en el instante $t$.
- $t_1, \dots, t_k$: instantes elegidos.
- $\mu(t)$: función de media.
- $K(s, t)$: función de covarianza o núcleo.
- $\boldsymbol{\mu}$: vector de medias $(\mu(t_1), \dots, \mu(t_k))$.
- $\mathbf{K}$: matriz de covarianza con entradas $K_{ij} = K(t_i, t_j)$.
- $\mathcal{N}(\boldsymbol{\mu}, \mathbf{K})$: normal multivariada con media $\boldsymbol{\mu}$ y covarianza $\mathbf{K}$.
:::

## Cómo usar la visualización

A la izquierda aparecen trayectorias muestreadas de un proceso gaussiano centrado, una por una; a la derecha, la matriz de covarianza $K(s, t)$ como mapa de calor, con la celda $(s, t)$ marcada. Las líneas verticales en $s$ y $t$ indican los instantes cuya covarianza y correlación se reportan.

El selector cambia el núcleo: cuadrático exponencial, exponencial, browniano y periódico. La escala de longitud $\ell$ controla qué tan lejos llega la correlación.

Experimentos sugeridos:

- Con el núcleo cuadrático exponencial, baja $\ell$ de 0.5 a 0.05 y observa que la franja del mapa de calor se angosta y las trayectorias oscilan más rápido.
- Cambia al núcleo exponencial con la misma $\ell$: la franja tiene el mismo ancho, pero las trayectorias son ásperas.
- Elige el núcleo browniano y observa que el mapa es más intenso hacia la esquina inferior derecha: la varianza crece con $t$.

## Ejemplo

Una estación mide la anomalía de temperatura a lo largo de un día, con el tiempo en fracciones de día. Se modela como proceso gaussiano centrado con núcleo cuadrático exponencial de varianza 1 grado² y escala $\ell = 0.2$.

1. Covarianza entre las 7 h 12 min ($s = 0.3$) y las 12 h ($t = 0.5$): $K(0.3, 0.5) = \exp\!\big(-0.2^2 / (2 \cdot 0.2^2)\big) = e^{-0.5} = 0.607$.
2. Como ambas varianzas son 1, la correlación es 0.607.
3. Si a las 7 h 12 min se observa una anomalía de $+1.5$ grados, la ley condicional de la anomalía a las 12 h es normal con media $0.607 \cdot 1.5 = 0.91$ y varianza $1 - 0.607^2 = 0.632$.
4. Un intervalo de 95 % para la anomalía de las 12 h es $0.91 \pm 1.96\sqrt{0.632} = 0.91 \pm 1.56$, es decir, de $-0.65$ a $2.47$ grados.
5. Entre las 7 h 12 min y las 19 h 12 min ($t = 0.8$) la covarianza es $\exp(-0.25/0.08) = 0.044$: casi no hay información compartida.

:::figura[El ejemplo de la estación: núcleo cuadrático exponencial con ℓ = 0.2; la celda marcada es K(0.3, 0.5) = 0.607.]{componente="ProcessFoundations"}
```yaml
modo: gaussiano
nucleo: cuadratico-exponencial
escala: 0.2
muestras: 10
s: 0.3
t: 0.5
```
:::

## Propiedades

- **Determinado por dos funciones.** Media y covarianza fijan todas las leyes finito-dimensionales.
- **Cerrado bajo operaciones lineales.** Sumas, integrales, derivadas y condicionamientos de un proceso gaussiano son gaussianos.
- **Independencia y correlación.** Para un proceso gaussiano, valores no correlacionados son independientes.
- **Estacionariedad.** Si $\mu$ es constante y $K(s, t)$ solo depende de $t - s$, el proceso es estrictamente estacionario.
- **Suavidad.** La regularidad de $K$ en la diagonal controla la de las trayectorias: el núcleo cuadrático exponencial da trayectorias infinitamente diferenciables, el exponencial trayectorias continuas pero no diferenciables.
- **Casos clásicos.** El movimiento browniano tiene $K(s, t) = \min(s, t)$; el proceso de Ornstein-Uhlenbeck estacionario, $K(s, t) \propto e^{-\theta|t - s|}$.

:::figura[Propiedad de suavidad: el núcleo exponencial, que corresponde al proceso de Ornstein-Uhlenbeck, produce trayectorias continuas pero ásperas.]{componente="ProcessFoundations"}
```yaml
modo: gaussiano
nucleo: exponencial
escala: 0.2
muestras: 6
s: 0.3
t: 0.5
```
:::

:::figura[Caso clásico: con K(s, t) = min(s, t) se obtiene el movimiento browniano; la varianza crece a lo largo de la diagonal.]{componente="ProcessFoundations"}
```yaml
modo: gaussiano
nucleo: browniano
muestras: 8
s: 0.4
t: 0.9
```
:::

:::figura[Caso periódico: con periodo 1 cada trayectoria termina en t = 1 con el mismo valor con el que empezó en t = 0, porque K(0, 1) = K(0, 0).]{componente="ProcessFoundations"}
```yaml
modo: gaussiano
nucleo: periodico
escala: 0.8
muestras: 5
s: 0.1
t: 0.6
```
:::

## Errores comunes

- **Creer que basta con que cada $X_t$ sea normal.** Un proceso con marginales normales no es gaussiano si alguna combinación lineal de sus valores no es normal.
- **Proponer una función de covarianza que no es semidefinida positiva.** Entonces alguna matriz $\mathbf{K}$ tendría varianzas negativas y el proceso no existe.
- **Confundir la escala de longitud con la amplitud.** $\ell$ controla qué tan rápido cambian las trayectorias en el tiempo; la varianza controla qué tan grandes son sus oscilaciones.

:::figura[Error común: escala de longitud contra amplitud. Con ℓ = 0.05 las trayectorias oscilan muy rápido pero conservan la misma amplitud que con ℓ = 0.2.]{componente="ProcessFoundations"}
```yaml
modo: gaussiano
nucleo: cuadratico-exponencial
escala: 0.05
muestras: 6
s: 0.3
t: 0.35
```
:::

## Conexiones

Es el caso de [[distribuciones-finito-dimensionales]] en el que cada una es una [[distribucion-normal-multivariada]], de modo que se aplican las fórmulas de [[marginales-y-condicionales-de-la-normal-multivariada]]. La condición sobre el núcleo es que cada matriz de covarianza pertenezca a las [[matrices-definidas-positivas-y-semidefinidas]], y para muestrear trayectorias se usa la [[descomposicion-de-cholesky]]. Con media constante y núcleo que depende del desfase, el proceso cumple la [[estacionariedad-estricta-y-debil]].

## Formulario

:::formula[Leyes finito-dimensionales]
$$
(X_{t_1}, \dots, X_{t_k}) \sim \mathcal{N}(\boldsymbol{\mu}, \mathbf{K})
$$

- $X_{t_i}$: valor del proceso en el instante $t_i$.
- $k$: número de instantes.
- $\mathcal{N}$: distribución normal multivariada.
- $\boldsymbol{\mu}$: vector de medias $\mu(t_i)$.
- $\mathbf{K}$: matriz con entradas $K(t_i, t_j)$.
:::

:::formula[Núcleo cuadrático exponencial]
$$
K(s, t) = \sigma^2 \exp\!\left(-\frac{(s - t)^2}{2\ell^2}\right)
$$

- $K(s, t)$: covarianza entre los valores en $s$ y $t$.
- $\sigma^2$: varianza de cada valor.
- $\ell$: escala de longitud.
- $\exp$: función exponencial.
:::

:::formula[Núcleo exponencial]
$$
K(s, t) = \sigma^2 \exp\!\left(-\frac{|s - t|}{\ell}\right)
$$

- $|s - t|$: distancia entre instantes.
- $\sigma^2$: varianza.
- $\ell$: escala de longitud.
:::

:::formula[Núcleo periódico]
$$
K(s, t) = \sigma^2 \exp\!\left(-\frac{2\sin^2(\pi |s - t| / p)}{\ell^2}\right)
$$

- $p$: periodo.
- $\sigma^2$: varianza.
- $\ell$: escala de longitud.
- $\sin$: función seno; $\pi$: la constante 3.1416.
:::

:::formula[Condicional de dos valores]
$$
X_t \mid X_s = x \ \sim\ \mathcal{N}\!\left(\mu(t) + \frac{K(s, t)}{K(s, s)}(x - \mu(s)),\ K(t, t) - \frac{K(s, t)^2}{K(s, s)}\right)
$$

- $x$: valor observado en $s$.
- $\mu(s)$, $\mu(t)$: medias del proceso.
- $K(s, s)$, $K(t, t)$: varianzas en $s$ y $t$.
- $K(s, t)$: covarianza entre ambos instantes.
:::

:::formula[Muestreo con Cholesky]
$$
\mathbf{x} = \boldsymbol{\mu} + \mathbf{L}\mathbf{z}, \qquad \mathbf{K} = \mathbf{L}\mathbf{L}^\top
$$

- $\mathbf{x}$: valores del proceso en la rejilla.
- $\boldsymbol{\mu}$: vector de medias.
- $\mathbf{z}$: vector de normales estándar independientes.
- $\mathbf{L}$: factor triangular inferior de Cholesky; $\mathbf{L}^\top$ su transpuesta.
- $\mathbf{K}$: matriz de covarianza.
:::
