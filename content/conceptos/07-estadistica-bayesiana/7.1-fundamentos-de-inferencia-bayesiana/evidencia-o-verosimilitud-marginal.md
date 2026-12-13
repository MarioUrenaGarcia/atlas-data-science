---
id: evidencia-o-verosimilitud-marginal
titulo: Evidencia o verosimilitud marginal
titulo_en: Evidence (marginal likelihood)
alias:
  - evidencia
  - verosimilitud marginal
  - verosimilitud integrada
  - constante de normalización
modulo: 7
submodulo: '7.1'
orden: 5
nivel: intermedio
prerrequisitos:
  - distribucion-posterior
etiquetas:
  - inferencia bayesiana
  - evidencia
  - comparación de modelos
  - normalización
resumen: >
  Probabilidad de los datos promediada sobre el prior. Normaliza la posterior y mide qué tan bien predijo
  un modelo, con su prior, los datos que se observaron.
formula: 'p(x) = \int p(x \mid \theta)\,p(\theta)\,d\theta'
visualizacion:
  componente: PosteriorExplorer
  parametros:
    modo: evidencia
    modelo: beta-binomial
    a: 1
    b: 1
    exitos: 8
    ensayos: 10
referencias:
  - clave: gelman-bda
  - clave: bishop
  - clave: mcelreath
publicado: true
---

## Intuición

Una estudiante responde un examen de 10 preguntas de verdadero o falso y acierta 8. Tres descripciones compiten: "acierta con una probabilidad cualquiera entre 0 y 1, sin preferencia", "contesta casi al azar, alrededor del 50 %" y "domina el tema, alrededor del 80 %". Cada descripción es un modelo con su prior.

Antes de ver el examen, cada modelo hace una predicción sobre el número de aciertos: el de azar espera alrededor de 5, el de dominio alrededor de 8, el uniforme reparte la probabilidad entre todos los resultados posibles. La evidencia de un modelo es la probabilidad que le había asignado al resultado observado, 8 aciertos, promediando sobre su prior.

El modelo de dominio predijo bien y obtiene la evidencia más alta. El de azar concentró su predicción lejos y obtiene la más baja. El uniforme queda en medio: al repartir su apuesta entre todos los resultados, no pierde mucho pero tampoco gana. Esa penalización a los modelos demasiado flexibles es una navaja de Occam automática.

## Definición

:::definicion[Evidencia]
Para un modelo $M$ con prior $p(\theta \mid M)$ y verosimilitud $p(x \mid \theta, M)$, la evidencia o verosimilitud marginal de los datos $x$ es
$$
p(x \mid M) = \int_\Theta p(x \mid \theta, M)\,p(\theta \mid M)\,d\theta = \mathbb{E}_{\theta \sim p(\theta \mid M)}\big[p(x \mid \theta, M)\big].
$$
Es el denominador de la posterior y la distribución predictiva previa evaluada en los datos observados.
:::

Para el modelo beta-binomial con prior $\operatorname{Beta}(a, b)$, $x$ éxitos y $n$ ensayos,
$$
p(x) = \binom{n}{x}\frac{B(a + x,\ b + n - x)}{B(a, b)},
$$
que es la función de masa beta-binomial.

:::nota[Qué significa cada símbolo]
- $M$: modelo, que incluye la verosimilitud y el prior.
- $\theta$: parámetro; $\Theta$: su espacio; $x$: datos observados.
- $p(x \mid M)$: evidencia del modelo $M$.
- $\mathbb{E}_{\theta \sim p(\theta \mid M)}$: esperanza respecto al prior.
- $B(\cdot, \cdot)$: función beta; $\binom{n}{x}$: coeficiente binomial.
- $a, b$: parámetros del prior; $n$: ensayos; $x$: éxitos.
:::

## Cómo usar la visualización

La vista muestra, para el prior elegido, la distribución predictiva previa del número de aciertos como barras, con la barra del resultado observado resaltada: su altura es la evidencia. A la derecha, el prior y su producto con la verosimilitud del resultado que se está construyendo: el área sombreada es la altura de esa barra. La animación construye las barras una por una. Los controles son $a$, $b$, las preguntas y los aciertos.

Experimentos sugeridos:

1. Cambia entre $\operatorname{Beta}(1, 1)$, $\operatorname{Beta}(20, 20)$ y $\operatorname{Beta}(8, 2)$ con 8 aciertos y compara la altura de la barra resaltada.
2. Con prior uniforme, comprueba que todas las barras miden lo mismo, $1/11$.
3. Con prior $\operatorname{Beta}(8, 2)$, cambia los aciertos a 3 y observa que la evidencia cae por debajo de la del modelo uniforme.

## Ejemplo

Datos: $x = 8$ aciertos en $n = 10$.

**Modelo uniforme**, $\operatorname{Beta}(1, 1)$:
$$
p(x) = \binom{10}{8}\frac{B(9, 3)}{B(1, 1)} = 45 \times \frac{8!\,2!}{11!} = \frac{1}{11} = 0.0909.
$$
Con prior uniforme, la predictiva previa asigna $1/11$ a cada número de aciertos de 0 a 10.

**Modelo de azar**, $\operatorname{Beta}(20, 20)$: $p(x) = 0.0567$.

**Modelo de dominio**, $\operatorname{Beta}(8, 2)$: $p(x) = 0.2090$.

El cociente de evidencias entre dominio y azar es $0.2090/0.0567 = 3.69$: los datos favorecen al modelo de dominio por un factor cercano a 3.7. Ese cociente es el factor de Bayes.

:::figura[Evidencia de 8 aciertos de 10 bajo el prior uniforme: 1/11]{componente="PosteriorExplorer"}
```yaml
modo: evidencia
modelo: beta-binomial
a: 1
b: 1
exitos: 8
ensayos: 10
```
:::

:::figura[Bajo el prior Beta(20, 20) la predicción se concentra en 5 y la evidencia de 8 baja a 0.057]{componente="PosteriorExplorer"}
```yaml
modo: evidencia
modelo: beta-binomial
a: 20
b: 20
exitos: 8
ensayos: 10
```
:::

:::figura[Bajo el prior Beta(8, 2) la evidencia sube a 0.209]{componente="PosteriorExplorer"}
```yaml
modo: evidencia
modelo: beta-binomial
a: 8
b: 2
exitos: 8
ensayos: 10
```
:::

## Propiedades

- **Normaliza la posterior.** $p(\theta \mid x) = p(x \mid \theta)\,p(\theta)/p(x)$; para estimar parámetros dentro de un modelo basta conocer la posterior salvo esta constante.
- **Regla de la cadena.** Para datos $x_1, \dots, x_n$, $p(x_{1:n}) = \prod_{i=1}^{n} p(x_i \mid x_{1:i-1})$: la evidencia es el producto de las predicciones secuenciales de cada dato dados los anteriores.
- **Navaja de Occam.** Como $\sum_x p(x \mid M) = 1$, un modelo que reparte probabilidad entre muchos resultados posibles asigna poca a cada uno. Un modelo flexible gana solo si el ajuste mejora lo suficiente para compensar.
- **Sensibilidad al prior.** A diferencia de la posterior, la evidencia depende fuertemente del ancho del prior, incluso con muchos datos. Un prior muy disperso reduce la evidencia aunque casi no cambie la posterior.

## Errores comunes

- **Comparar modelos con priors impropios.** Si el prior no integra 1, la evidencia está definida solo salvo una constante arbitraria y no sirve para comparar modelos.
- **Elegir el modelo con mayor verosimilitud maximizada.** La verosimilitud máxima siempre favorece al modelo más flexible. La evidencia promedia sobre el prior en lugar de maximizar, y por eso penaliza la flexibilidad.
- **Creer que la evidencia es la probabilidad del modelo.** $p(x \mid M)$ es la probabilidad de los datos bajo el modelo. La probabilidad del modelo dados los datos, $P(M \mid x)$, requiere además una probabilidad a priori para cada modelo.

## Conexiones

La evidencia es el denominador de la [[distribucion-posterior]] y una aplicación de la [[ley-de-probabilidad-total]] a un parámetro continuo. Evaluada en todos los resultados posibles es la distribución predictiva previa. El cociente de evidencias de dos modelos es el factor de Bayes, base de la comparación bayesiana de modelos. Su cálculo aproximado es uno de los objetivos de la aproximación de Laplace y de la cota inferior de la evidencia (ELBO). En el modelo beta-binomial coincide con la [[distribucion-beta-binomial]].

## Formulario

:::formula[Evidencia]
$$
p(x \mid M) = \int_\Theta p(x \mid \theta, M)\,p(\theta \mid M)\,d\theta
$$
- $M$: modelo; $\theta$: parámetro; $\Theta$: espacio de parámetros.
- $p(x \mid \theta, M)$: verosimilitud; $p(\theta \mid M)$: prior.
:::

:::formula[Evidencia beta-binomial]
$$
p(x) = \binom{n}{x}\frac{B(a + x,\ b + n - x)}{B(a, b)}
$$
- $x$: éxitos; $n$: ensayos; $a, b$: parámetros del prior beta.
- $B(\cdot, \cdot)$: función beta.
:::

:::formula[Evidencia como producto de predicciones]
$$
p(x_{1:n}) = \prod_{i=1}^{n} p(x_i \mid x_{1:i-1})
$$
- $x_{1:n}$: datos $x_1, \dots, x_n$; $x_{1:i-1}$: datos anteriores al $i$-ésimo (vacío si $i = 1$).
- $p(x_i \mid x_{1:i-1})$: predicción del dato $i$ con la posterior de los anteriores.
:::

:::formula[Cociente de evidencias]
$$
B_{12} = \frac{p(x \mid M_1)}{p(x \mid M_2)}
$$
- $B_{12}$: factor de Bayes del modelo $M_1$ frente a $M_2$.
- $p(x \mid M_k)$: evidencia del modelo $k$.
:::
