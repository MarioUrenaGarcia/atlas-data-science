---
id: funcion-score
titulo: Función score
titulo_en: Score function
alias:
  - score
  - función puntaje
  - gradiente de la log-verosimilitud
modulo: 6
submodulo: '6.2'
orden: 21
nivel: intermedio
prerrequisitos:
  - log-verosimilitud
etiquetas:
  - inferencia
  - verosimilitud
  - derivadas
  - estimación puntual
resumen: >
  Es la derivada de la log-verosimilitud respecto al parámetro. Indica hacia dónde crece la verosimilitud,
  se anula en el estimador de máxima verosimilitud y tiene esperanza cero en el valor verdadero.
formula: 'U(\theta) = \frac{\partial \ell(\theta)}{\partial \theta} = \sum_{i=1}^{n} \frac{\partial}{\partial\theta}\log f(x_i;\, \theta)'
visualizacion:
  componente: LikelihoodLab
  parametros:
    modo: score
    modelo: poisson
    theta: 2.5
    n: 20
referencias:
  - clave: casella-berger
    capitulo: '7'
  - clave: wasserman
publicado: true
---

## Intuición

Imaginemos la log-verosimilitud como el perfil de una colina y a un caminante que solo puede sentir la inclinación del suelo bajo sus pies. Si el suelo sube hacia la derecha, conviene moverse a la derecha; si sube hacia la izquierda, a la izquierda; si está plano, está en la cima. La **función score** es esa inclinación: la pendiente de la log-verosimilitud en cada valor del parámetro.

Su signo dice en qué dirección mejora el ajuste y su tamaño, qué tan rápido. En el estimador de máxima verosimilitud vale cero. Hay un hecho menos evidente: si se evalúa en el valor verdadero del parámetro, la score es una variable aleatoria (cambia con la muestra) cuyo promedio es cero. En el valor verdadero, los datos no empujan sistemáticamente ni hacia arriba ni hacia abajo.

## Definición

:::definicion[Función score]
La **función score** es la derivada de la log-verosimilitud:
$$
U(\theta) = \ell'(\theta) = \sum_{i=1}^{n} \frac{\partial}{\partial\theta}\log f(x_i;\, \theta).
$$
Con varios parámetros es el vector gradiente $\nabla_{\boldsymbol{\theta}}\,\ell(\boldsymbol{\theta})$.
:::

Bajo condiciones de regularidad (se puede derivar dentro de la integral y el soporte no depende de $\theta$), evaluada en el valor verdadero $\theta_0$ cumple
$$
\mathbb{E}_{\theta_0}[U(\theta_0)] = 0,\qquad \operatorname{Var}_{\theta_0}(U(\theta_0)) = n\,I(\theta_0).
$$
El estimador de máxima verosimilitud resuelve la **ecuación score** $U(\hat{\theta}) = 0$.

:::nota[Qué significa cada símbolo]
- $U(\theta)$: función score; $\ell'(\theta)$: derivada de la log-verosimilitud.
- $f(x;\, \theta)$: densidad o masa del modelo; $x_1, \dots, x_n$: datos; $n$: tamaño.
- $\nabla_{\boldsymbol{\theta}}$: gradiente respecto al vector de parámetros $\boldsymbol{\theta}$.
- $\theta_0$: valor verdadero; $\hat{\theta}$: estimador de máxima verosimilitud.
- $I(\theta)$: información de Fisher de una observación.
:::

## Cómo usar la visualización

Con 20 conteos de Poisson simulados con tasa 2.5, un punto recorre el eje de $\lambda$. Arriba se dibuja la log-verosimilitud y su tangente en el punto; abajo, la función score, que es la pendiente de esa tangente. Al terminar, el punto se detiene en $\hat{\lambda}$, donde la tangente es horizontal y la score vale cero.

Experimentos sugeridos:

1. Seguir el recorrido: la score es positiva a la izquierda del máximo y negativa a la derecha.
2. Subir $n$ a 200: la score se vuelve más empinada y cruza el cero con más decisión.
3. Cambiar la semilla: el cruce se mueve alrededor de 2.5, porque $U(2.5)$ varía de muestra en muestra con media cero.

## Ejemplo

Accidentes por semana en un cruce durante seis semanas: 2, 0, 1, 3, 1 y 2. Modelo de Poisson con tasa $\lambda$.

1. Log-verosimilitud: $\ell(\lambda) = 9\log\lambda - 6\lambda + c$, porque $\sum x_i = 9$.
2. Score: $U(\lambda) = 9/\lambda - 6$.
3. $U(1) = 3 > 0$: con $\lambda = 1$ conviene aumentar la tasa.
4. $U(2) = 4.5 - 6 = -1.5 < 0$: con $\lambda = 2$ conviene disminuirla.
5. $U(\lambda) = 0$ en $\hat{\lambda} = 9/6 = 1.5$ accidentes por semana.

:::figura[Seis semanas simuladas con tasa 1.5: la score cruza el cero en el estimador de esa muestra, que varía de una muestra a otra alrededor de la tasa verdadera.]{componente="LikelihoodLab"}
```yaml
modo: score
modelo: poisson
theta: 1.5
n: 6
```
:::

## Propiedades

- **Esperanza cero en el valor verdadero:** en el ejemplo de Poisson, $\mathbb{E}[\sum X_i/\lambda_0 - n] = n\lambda_0/\lambda_0 - n = 0$.
- **Varianza igual a la información:** $\operatorname{Var}(U(\theta_0)) = n\,I(\theta_0)$; para la Poisson, $n/\lambda_0$.
- **Aditividad:** la score de datos independientes es la suma de las scores individuales, de modo que por el teorema central del límite $U(\theta_0)/\sqrt{n\,I(\theta_0)}$ es aproximadamente normal estándar.
- **Pendiente negativa en el máximo:** $U'(\hat{\theta}) = \ell''(\hat{\theta}) < 0$.

:::figura[Media de una normal con desviación 1: la score es una recta, proporcional a la diferencia entre la media muestral y μ, que cruza el cero en la media muestral.]{componente="LikelihoodLab"}
```yaml
modo: score
modelo: normal-media
theta: 1
n: 50
```
:::

## Errores comunes

- **Creer que la score vale cero en el valor verdadero.** Vale cero en $\hat{\theta}$; en $\theta_0$ solo su esperanza es cero.
- **Olvidar que $U(\theta) = 0$ puede tener varias soluciones.** Algunas pueden ser mínimos o máximos locales.
- **Aplicar $\mathbb{E}[U] = 0$ cuando el soporte depende del parámetro.** En la uniforme en $(0, \theta)$ la regularidad falla y la identidad no se cumple.

:::figura[Localización de una Cauchy con datos en dos grupos e inicio en -2: la score se anula en un máximo global (1.453), en un máximo local (-3.530) y en un mínimo (-2.630), y Newton-Raphson termina en este último.]{componente="LikelihoodLab"}
```yaml
modo: newton
inicio: -2
```
:::

## Conexiones

La score es la derivada de la [[log-verosimilitud]], usando la idea de [[derivada-como-pendiente-y-razon-de-cambio]]. Igualarla a cero da la [[maxima-verosimilitud]]. Su varianza es la [[informacion-de-fisher]] y su derivada cambiada de signo es la [[informacion-observada]]; ambas intervienen en la [[cota-de-cramer-rao]] y en la [[maximizacion-numerica-de-la-verosimilitud]].

## Formulario

:::formula[Score]
$$
U(\theta) = \sum_{i=1}^{n} \frac{\partial}{\partial\theta}\log f(x_i;\, \theta)
$$

- $U$: score; $f$: densidad o masa; $x_i$: datos; $n$: tamaño; $\theta$: parámetro.
:::

:::formula[Momentos de la score]
$$
\mathbb{E}_{\theta_0}[U(\theta_0)] = 0,\qquad \operatorname{Var}_{\theta_0}(U(\theta_0)) = n\,I(\theta_0)
$$

- $\theta_0$: valor verdadero; $I$: información de Fisher de una observación.
:::

:::formula[Poisson]
$$
U(\lambda) = \frac{\sum x_i}{\lambda} - n
$$

- $\lambda$: tasa; $x_i$: conteos; $n$: número de observaciones.
:::

:::formula[Score estandarizada]
$$
Z = \frac{U(\theta_0)}{\sqrt{n\,I(\theta_0)}} \;\dot\sim\; \mathcal{N}(0, 1)
$$

- $U$: score; $I$: información de Fisher por observación; $\theta_0$: valor verdadero.
:::
