---
id: propiedades-asintoticas-del-estimador-de-maxima-verosimilitud
titulo: Propiedades asintóticas del estimador de máxima verosimilitud
titulo_en: Asymptotic properties of the maximum likelihood estimator
alias:
  - normalidad asintótica del EMV
  - eficiencia asintótica
  - teoría asintótica de la verosimilitud
modulo: 6
submodulo: '6.2'
orden: 25
nivel: intermedio
prerrequisitos:
  - maxima-verosimilitud
  - informacion-de-fisher
  - convergencia-en-distribucion
  - consistencia
etiquetas:
  - inferencia
  - asintótica
  - normalidad
  - eficiencia
resumen: >
  Con muestras grandes y un modelo regular, el estimador de máxima verosimilitud es consistente, tiene
  distribución aproximadamente normal centrada en el valor verdadero y su varianza alcanza la cota de Cramér-Rao.
formula: '\sqrt{n}\,(\hat{\theta}_n - \theta) \xrightarrow{d} \mathcal{N}\Big(0,\ \frac{1}{I(\theta)}\Big)'
visualizacion:
  componente: LikelihoodLab
  parametros:
    modo: asintotica
    modelo: exponencial
    theta: 1.2
    n: 10
referencias:
  - clave: casella-berger
    capitulo: '10'
  - clave: wasserman
publicado: true
---

## Intuición

La log-verosimilitud es una suma de contribuciones independientes, una por observación. Con muchos datos, la ley de los grandes números hace que esa suma, dividida entre $n$, se parezca a su valor esperado, que tiene su máximo en el parámetro verdadero; por eso el estimador se acerca al valor verdadero. La pendiente de la suma en el valor verdadero, la score, es también una suma de términos independientes con media cero, y el teorema central del límite la vuelve aproximadamente normal.

El estimador hereda esa normalidad: con muestras grandes se comporta como una normal centrada en el parámetro con varianza $1/(n\,I(\theta))$, la menor posible según la cota de Cramér-Rao. Estos tres hechos (consistencia, normalidad y eficiencia) son la razón por la que la máxima verosimilitud es el método de referencia y justifican los intervalos de la forma $\hat{\theta} \pm 1.96\,\operatorname{ee}$.

## Definición

:::teorema[Comportamiento asintótico del estimador de máxima verosimilitud]
Sea $\hat{\theta}_n$ el estimador de máxima verosimilitud a partir de $n$ observaciones independientes de un modelo regular con valor verdadero $\theta$ en el interior del espacio de parámetros. Entonces:

1. **Consistencia:** $\hat{\theta}_n \xrightarrow{P} \theta$.
2. **Normalidad asintótica:** $\sqrt{n}\,(\hat{\theta}_n - \theta) \xrightarrow{d} \mathcal{N}\big(0,\ 1/I(\theta)\big)$.
3. **Eficiencia asintótica:** la varianza asintótica $1/I(\theta)$ es la de la cota de Cramér-Rao.
:::

Las condiciones de regularidad incluyen que el modelo sea identificable, que el soporte no dependa de $\theta$, que la log-verosimilitud sea tres veces derivable con derivadas acotadas en un entorno del valor verdadero y que $0 < I(\theta) < \infty$. En la práctica, $\hat{\theta} \approx \mathcal{N}\big(\theta,\ 1/J(\hat{\theta})\big)$, con la información observada $J$.

:::nota[Qué significa cada símbolo]
- $\hat{\theta}_n$: estimador de máxima verosimilitud con $n$ observaciones; $\theta$: valor verdadero.
- $\xrightarrow{P}$: convergencia en probabilidad; $\xrightarrow{d}$: convergencia en distribución.
- $\mathcal{N}(0, v)$: normal con media 0 y varianza $v$.
- $I(\theta)$: información de Fisher de una observación; $J(\hat{\theta})$: información observada de la muestra.
- $\operatorname{ee}$: error estándar.
:::

## Cómo usar la visualización

Cada muestra de 10 duraciones exponenciales con tasa 1.2 da un estimador $\hat{\lambda}$, que se estandariza como $Z = \sqrt{n\,I(\lambda)}\,(\hat{\lambda} - \lambda) = \sqrt{n}\,(\hat{\lambda} - \lambda)/\lambda$. El histograma de 1000 valores de $Z$ se compara con la normal estándar; las lecturas dan la media, la desviación y la proporción entre -1.96 y 1.96.

Experimentos sugeridos:

1. Con $n = 10$ el histograma está sesgado a la derecha y su media es positiva: el estimador sobrestima en promedio.
2. Subir $n$ a 200: el histograma se ajusta a la campana y la proporción central se acerca al 95 %.
3. Bajar $n$ a 3: la aproximación normal falla claramente.

## Ejemplo

Tiempos de vida de 50 componentes, exponenciales con tasa $\lambda$; la estimación resultó $\hat{\lambda} = 2.1$ fallas por año.

1. Información por observación: $I(\lambda) = 1/\lambda^2$.
2. Varianza aproximada: $\hat{\lambda}^2/n = 4.41/50 = 0.0882$; error estándar $0.297$.
3. Intervalo aproximado al 95 %: $2.1 \pm 1.96 \times 0.297 = (1.52,\ 2.68)$.
4. La justificación es asintótica: con $n = 50$ la aproximación es razonable, con $n = 5$ no lo sería.

:::figura[Muestras de 50 duraciones con tasa 2: los estimadores estandarizados ya se acercan a la normal estándar, con alrededor de 93 % dentro de ±1.96 y una ligera asimetría.]{componente="LikelihoodLab"}
```yaml
modo: asintotica
modelo: exponencial
theta: 2
n: 50
```
:::

## Propiedades

- **Varianza asintótica mínima** entre estimadores regulares.
- **Método delta:** para $g$ derivable, $\sqrt{n}\,(g(\hat{\theta}_n) - g(\theta)) \xrightarrow{d} \mathcal{N}\big(0,\ g'(\theta)^2/I(\theta)\big)$.
- **Exactitud en casos especiales:** para la media de una normal con varianza conocida, la normalidad es exacta para cualquier $n$.
- **Base de las pruebas:** las pruebas de Wald, de razón de verosimilitudes y score se construyen con estos resultados.

:::figura[Media de una normal con desviación 1 y muestras de 3: la distribución estandarizada es exactamente normal aun con tan pocos datos.]{componente="LikelihoodLab"}
```yaml
modo: asintotica
modelo: normal-media
theta: 0
n: 3
```
:::

## Errores comunes

- **Aplicar la aproximación normal con muestras pequeñas.** El sesgo y la asimetría pueden ser grandes, sobre todo cerca de la frontera del espacio de parámetros.
- **Olvidar las condiciones de regularidad.** En la uniforme en $(0, \theta)$, $n(\theta - X_{(n)})$ tiende a una exponencial, no a una normal, y la escala es $n$, no $\sqrt{n}$.
- **Usar la varianza asintótica para un modelo mal especificado.** Entonces la varianza correcta es la del sándwich, no $1/I(\theta)$.

:::figura[Proporción 0.05 con muestras de 20: el estimador solo toma unos pocos valores cerca de la frontera, así que el histograma es una red de barras aisladas aunque su media y su desviación se parezcan a las de la normal.]{componente="LikelihoodLab"}
```yaml
modo: asintotica
modelo: bernoulli
theta: 0.05
n: 20
```
:::

## Conexiones

Estos resultados combinan la [[consistencia]], la [[convergencia-en-distribucion]] y la [[informacion-de-fisher]], y muestran que la [[maxima-verosimilitud]] alcanza en el límite la [[cota-de-cramer-rao]]. En la práctica se usa la [[informacion-observada]] para el error estándar, y el [[metodo-delta]] extiende el resultado a funciones del parámetro, en línea con la [[invariancia-del-estimador-de-maxima-verosimilitud]].

## Formulario

:::formula[Normalidad asintótica]
$$
\sqrt{n}\,(\hat{\theta}_n - \theta) \xrightarrow{d} \mathcal{N}\Big(0,\ \frac{1}{I(\theta)}\Big)
$$

- $\hat{\theta}_n$: estimador; $\theta$: valor verdadero; $I$: información de Fisher; $n$: tamaño.
:::

:::formula[Intervalo aproximado]
$$
\hat{\theta} \pm z_{1-\alpha/2}\,\frac{1}{\sqrt{J(\hat{\theta})}}
$$

- $z_{1-\alpha/2}$: cuantil normal (1.96 para 95 %); $J$: información observada; $\alpha$: nivel de error.
:::

:::formula[Método delta]
$$
\sqrt{n}\,\big(g(\hat{\theta}_n) - g(\theta)\big) \xrightarrow{d} \mathcal{N}\Big(0,\ \frac{g'(\theta)^2}{I(\theta)}\Big)
$$

- $g$: función derivable del parámetro; $g'$: su derivada.
:::

:::formula[Excepción de la uniforme]
$$
n\big(\theta - X_{(n)}\big) \xrightarrow{d} \text{Exponencial con media } \theta
$$

- $X_{(n)}$: máximo de la muestra; la escala es $n$, no $\sqrt{n}$.
:::
