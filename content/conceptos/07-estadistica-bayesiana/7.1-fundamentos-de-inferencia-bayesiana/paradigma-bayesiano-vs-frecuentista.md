---
id: paradigma-bayesiano-vs-frecuentista
titulo: Paradigma bayesiano vs frecuentista
titulo_en: Bayesian vs frequentist paradigm
alias:
  - bayesianos y frecuentistas
  - escuelas de inferencia
modulo: 7
submodulo: '7.1'
orden: 1
nivel: intermedio
prerrequisitos:
  - interpretacion-subjetiva-o-bayesiana
  - teorema-de-bayes
  - intervalo-de-confianza
  - maxima-verosimilitud
etiquetas:
  - inferencia bayesiana
  - inferencia frecuentista
  - interpretación de la probabilidad
  - parámetros
resumen: >
  Dos formas de hacer inferencia: la frecuentista trata el parámetro como fijo y evalúa procedimientos por su
  comportamiento en muestras repetidas; la bayesiana lo trata como incierto y actualiza una distribución con los datos.
formula: 'p(\theta \mid x) \propto p(x \mid \theta)\,p(\theta)'
visualizacion:
  componente: PosteriorExplorer
  parametros:
    modo: paradigmas
    modelo: beta-binomial
    a: 1
    b: 1
    exitos: 7
    ensayos: 10
referencias:
  - clave: wasserman
  - clave: gelman-bda
  - clave: mcelreath
publicado: true
---

## Intuición

Un hospital prueba un tratamiento nuevo en 10 pacientes y 7 se curan. La pregunta es qué tan eficaz es el tratamiento en general.

Una estadística frecuentista responde con un procedimiento: "si repitiera este estudio muchas veces, el intervalo que calculo cubriría la tasa verdadera el 95 % de las veces". La tasa verdadera es un número fijo y desconocido; lo aleatorio son los datos. Por eso no tiene sentido, en ese marco, decir "la tasa está entre 0.42 y 0.98 con probabilidad 0.95": o lo está o no lo está.

Una estadística bayesiana trata la tasa desconocida como algo sobre lo que tiene incertidumbre, y describe esa incertidumbre con una distribución. Antes de los datos usa una distribución a priori; después, la combina con los datos y obtiene una distribución posterior. Con ella sí puede decir "dada la información disponible, la probabilidad de que la tasa supere 0.5 es 0.89".

Ninguna de las dos posturas es un error. Responden preguntas distintas: la frecuentista garantiza propiedades de largo plazo de un método; la bayesiana da una descripción de la incertidumbre condicionada a los datos que se observaron.

## Definición

En ambos paradigmas hay un modelo para los datos $x$ que depende de un parámetro $\theta$, con densidad o función de masa $p(x \mid \theta)$.

:::definicion[Inferencia frecuentista]
El parámetro $\theta$ es una constante desconocida. Un procedimiento (estimador, intervalo, prueba) es una función de los datos, y se evalúa por su distribución muestral: sesgo, varianza, cobertura $P_\theta(\theta \in C(X)) \ge 1 - \alpha$ para todo $\theta$, o tasa de error tipo I.
:::

:::definicion[Inferencia bayesiana]
El parámetro $\theta$ se modela como una variable aleatoria con distribución a priori $p(\theta)$. Toda la inferencia se basa en la distribución posterior
$$
p(\theta \mid x) = \frac{p(x \mid \theta)\,p(\theta)}{p(x)}, \qquad p(x) = \int p(x \mid \theta)\,p(\theta)\,d\theta,
$$
que existe siempre que $0 < p(x) < \infty$.
:::

:::nota[Qué significa cada símbolo]
- $\theta$: parámetro desconocido; $x$: datos observados.
- $p(x \mid \theta)$: modelo de los datos; visto como función de $\theta$ es la verosimilitud.
- $p(\theta)$: distribución a priori; $p(\theta \mid x)$: distribución posterior.
- $p(x)$: evidencia, constante que hace que la posterior integre 1.
- $C(X)$: intervalo calculado con los datos aleatorios $X$; $1 - \alpha$: nivel de confianza.
- $P_\theta$: probabilidad calculada suponiendo que el valor verdadero es $\theta$.
:::

## Cómo usar la visualización

La vista muestra, para datos binomiales, el intervalo de confianza de Wald arriba y la distribución posterior abajo, con su intervalo creíble sombreado. Los controles fijan el número de ensayos, el número de éxitos y los parámetros $a$ y $b$ de la distribución a priori beta.

Experimentos sugeridos:

1. Con prior uniforme ($a = b = 1$), aumenta los ensayos manteniendo la proporción de éxitos y observa que el intervalo de confianza y el intervalo creíble se vuelven casi iguales.
2. Con 10 ensayos, cambia a un prior concentrado en 0.5 ($a = b = 20$) y observa que la posterior se desplaza hacia 0.5, mientras el intervalo de confianza no cambia.
3. Pon 10 éxitos de 10 ensayos y observa que el intervalo de Wald colapsa a un punto, mientras la posterior sigue dando un intervalo de ancho positivo.

## Ejemplo

Datos: 7 curados de $n = 10$ pacientes.

**Frecuentista.** El estimador de máxima verosimilitud es $\hat{p} = 7/10 = 0.7$, con error estándar $\sqrt{0.7 \times 0.3 / 10} = 0.1449$. El intervalo de Wald al 95 % es
$$
0.7 \pm 1.96 \times 0.1449 = [0.416,\ 0.984].
$$
Su interpretación: el método que lo produce cubre la tasa verdadera en aproximadamente el 95 % de los estudios repetidos (con $n = 10$ la aproximación normal es burda y la cobertura real es menor).

**Bayesiano.** Con prior uniforme, $p \sim \operatorname{Beta}(1, 1)$, la posterior es $\operatorname{Beta}(1 + 7,\ 1 + 3) = \operatorname{Beta}(8, 4)$. Su media es $8/12 = 0.667$ y el intervalo creíble central al 95 % es $[0.390,\ 0.891]$. Además, $P(p > 0.5 \mid x) = 0.887$.

:::figura[Intervalo de Wald y posterior Beta(8, 4) para 7 curados de 10]{componente="PosteriorExplorer"}
```yaml
modo: paradigmas
modelo: beta-binomial
a: 1
b: 1
exitos: 7
ensayos: 10
```
:::

## Propiedades

- **Con muchos datos coinciden en la práctica.** Bajo condiciones de regularidad (modelo identificable, prior continuo y positivo en el valor verdadero), la posterior se aproxima a una normal centrada en el estimador de máxima verosimilitud con varianza igual al inverso de la información de Fisher (teorema de Bernstein-von Mises). Los intervalos creíbles tienen entonces cobertura frecuentista cercana al nivel nominal.
- **Con pocos datos difieren.** El prior pesa tanto como unos cuantos datos y los intervalos pueden ser muy distintos.
- **Condicionalidad.** La posterior depende de los datos solo a través de la verosimilitud (principio de verosimilitud). Los procedimientos frecuentistas, como el valor p, pueden depender también de resultados que no ocurrieron, por ejemplo de la regla para detener el estudio.
- **Decisiones.** Los estimadores bayesianos minimizan el riesgo posterior esperado, y bajo condiciones generales los estimadores admisibles son límites de estimadores bayesianos.

:::figura[Con 200 ensayos y 140 éxitos el intervalo de Wald y el creíble casi coinciden]{componente="PosteriorExplorer"}
```yaml
modo: paradigmas
modelo: beta-binomial
a: 1
b: 1
exitos: 140
ensayos: 200
```
:::

## Errores comunes

- **Leer un intervalo de confianza como creíble.** Decir "la tasa está en $[0.416, 0.984]$ con probabilidad 0.95" mezcla los marcos. El 95 % es una propiedad del método, no de este intervalo concreto. La afirmación probabilística sobre el parámetro solo es válida con una posterior.
- **Creer que el enfoque bayesiano es subjetivo y el frecuentista objetivo.** Ambos dependen de supuestos: el frecuentista elige el modelo, el estimador y el nivel; el bayesiano además el prior. El prior es explícito y se puede examinar con un análisis de sensibilidad.
- **Pensar que un prior uniforme hace que las respuestas coincidan siempre.** Con 10 de 10 éxitos, el intervalo de Wald es $[1, 1]$ y la posterior $\operatorname{Beta}(11, 1)$ da un intervalo creíble al 95 % de $[0.715,\ 0.998]$; la diferencia es grande precisamente cuando hay pocos datos.

:::figura[Con 10 éxitos de 10 el intervalo de Wald colapsa y la posterior no]{componente="PosteriorExplorer"}
```yaml
modo: paradigmas
modelo: beta-binomial
a: 1
b: 1
exitos: 10
ensayos: 10
```
:::

## Conexiones

La herramienta central del enfoque bayesiano es el [[teorema-de-bayes]] aplicado a parámetros, que produce la [[distribucion-posterior]] a partir de la [[distribucion-a-priori]] y la [[verosimilitud-en-el-enfoque-bayesiano|verosimilitud]]. Del lado frecuentista están el [[intervalo-de-confianza]], la [[maxima-verosimilitud]] y el [[valor-p]]. La comparación entre ambos intervalos se retoma en intervalos creíbles, y la base filosófica está en [[interpretacion-subjetiva-o-bayesiana]].

## Formulario

:::formula[Regla de Bayes para parámetros]
$$
p(\theta \mid x) = \frac{p(x \mid \theta)\,p(\theta)}{p(x)}
$$
- $\theta$: parámetro; $x$: datos observados.
- $p(\theta \mid x)$: distribución posterior; $p(\theta)$: distribución a priori.
- $p(x \mid \theta)$: verosimilitud de los datos.
- $p(x)$: evidencia o verosimilitud marginal.
:::

:::formula[Evidencia]
$$
p(x) = \int p(x \mid \theta)\,p(\theta)\,d\theta
$$
- $p(x)$: probabilidad de los datos promediada sobre el prior.
- La integral recorre todos los valores posibles de $\theta$.
:::

:::formula[Cobertura frecuentista]
$$
P_\theta\big(\theta \in C(X)\big) \ge 1 - \alpha \quad \text{para todo } \theta
$$
- $C(X)$: intervalo calculado a partir de los datos aleatorios $X$.
- $P_\theta$: probabilidad cuando el parámetro verdadero es $\theta$.
- $1 - \alpha$: nivel de confianza, por ejemplo 0.95.
:::

:::formula[Intervalo de Wald para una proporción]
$$
\hat{p} \pm z_{1-\alpha/2}\sqrt{\frac{\hat{p}(1 - \hat{p})}{n}}
$$
- $\hat{p}$: proporción observada de éxitos; $n$: número de ensayos.
- $z_{1-\alpha/2}$: cuantil de la normal estándar, 1.96 para el 95 %.
:::

:::formula[Posterior beta-binomial]
$$
p \mid x \sim \operatorname{Beta}(a + x,\ b + n - x)
$$
- $p$: probabilidad de éxito; $x$: número de éxitos en $n$ ensayos.
- $a, b > 0$: parámetros de la distribución a priori $\operatorname{Beta}(a, b)$.
:::
