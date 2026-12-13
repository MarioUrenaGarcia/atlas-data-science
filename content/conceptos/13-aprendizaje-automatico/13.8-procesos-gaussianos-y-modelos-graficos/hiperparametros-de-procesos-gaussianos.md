---
id: hiperparametros-de-procesos-gaussianos
titulo: Hiperparámetros de procesos gaussianos
titulo_en: Gaussian process hyperparameters
alias:
  - verosimilitud marginal
  - evidencia del modelo
  - escala de longitud
  - segundo nivel de inferencia
modulo: 13
submodulo: '13.8'
orden: 3
nivel: avanzado
prerrequisitos:
  - funciones-de-covarianza-para-procesos-gaussianos
etiquetas:
  - procesos gaussianos
  - selección de modelos
  - verosimilitud marginal
  - navaja de Occam
resumen: >
  Los parámetros del núcleo y la varianza del ruido se eligen maximizando la verosimilitud marginal, que
  integra la función desconocida y equilibra el ajuste a los datos con la complejidad del modelo.
formula: '\log p(\mathbf{y} \mid \boldsymbol{\theta}) = -\tfrac{1}{2}\mathbf{y}^\top\mathbf{K}_y^{-1}\mathbf{y} - \tfrac{1}{2}\log|\mathbf{K}_y| - \tfrac{n}{2}\log 2\pi'
visualizacion:
  componente: GaussianProcessViz
  parametros:
    modo: hiperparametros
    puntos:
      - [-4, -0.8]
      - [-2.5, 0.6]
      - [-1, 0.9]
      - [0.5, -0.2]
      - [2, -1]
      - [3.5, 0.4]
    ruido: 0.05
referencias:
  - clave: bishop
    capitulo: '6.4'
  - clave: murphy
publicado: true
---

## Intuición

Un proceso gaussiano con núcleo gaussiano tiene perillas: la escala de longitud, que dice qué tan rápido cambia la función; la varianza de la señal, que dice cuánto se aleja de cero; y la varianza del ruido. Con una escala muy corta casi cualquier conjunto de puntos parece ruido independiente; con una muy larga la función es casi constante y los datos que suben y bajan son muy improbables.

La verosimilitud marginal mide qué tan probables eran los datos bajo cada configuración, promediando sobre todas las funciones que el prior permite. Un modelo demasiado rígido no explica los datos; uno demasiado flexible reparte su probabilidad entre tantos conjuntos de datos posibles que a los observados les toca poco. El máximo cae en medio, y por eso la verosimilitud marginal aplica de manera automática una navaja de Occam. Se maximiza con métodos de gradiente, porque tiene derivadas cerradas respecto de los hiperparámetros.

## Definición

:::definicion[Verosimilitud marginal de un proceso gaussiano]
Sean $\boldsymbol{\theta}$ los hiperparámetros del núcleo y del ruido y $\mathbf{K}_y = \mathbf{K}_{\boldsymbol{\theta}} + \sigma_n^2\mathbf{I}$. La log verosimilitud marginal es
$$
\log p(\mathbf{y} \mid \boldsymbol{\theta}) = \underbrace{-\tfrac{1}{2}\mathbf{y}^\top\mathbf{K}_y^{-1}\mathbf{y}}_{\text{ajuste}} \underbrace{- \tfrac{1}{2}\log|\mathbf{K}_y|}_{\text{complejidad}} - \tfrac{n}{2}\log 2\pi,
$$
y el estimador de tipo II es $\hat{\boldsymbol{\theta}} = \arg\max_{\boldsymbol{\theta}} \log p(\mathbf{y} \mid \boldsymbol{\theta})$.
:::

La derivada respecto de un hiperparámetro $\theta_j$ es $\tfrac{1}{2}\operatorname{tr}\big((\boldsymbol{\alpha}\boldsymbol{\alpha}^\top - \mathbf{K}_y^{-1})\,\partial\mathbf{K}_y/\partial\theta_j\big)$, con $\boldsymbol{\alpha} = \mathbf{K}_y^{-1}\mathbf{y}$.

:::nota[Qué significa cada símbolo]
- $\boldsymbol{\theta}$: hiperparámetros, por ejemplo escala $l$, varianza $\sigma_f^2$ y ruido $\sigma_n^2$.
- $\mathbf{K}_{\boldsymbol{\theta}}$: matriz de covarianzas entre las entradas, que depende de $\boldsymbol{\theta}$.
- $\mathbf{K}_y$: covarianza de las observaciones; $\mathbf{I}$: identidad.
- $\mathbf{y}$: observaciones; $n$: su número.
- $|\mathbf{K}_y|$: determinante.
- $\hat{\boldsymbol{\theta}}$: hiperparámetros que maximizan la verosimilitud marginal.
- $\operatorname{tr}$: traza; $\boldsymbol{\alpha}$: vector auxiliar $\mathbf{K}_y^{-1}\mathbf{y}$; $\theta_j$: un hiperparámetro.
:::

## Cómo usar la visualización

A la izquierda está el ajuste con la escala actual y, a la derecha, la log verosimilitud marginal contra $\log_{10} l$ para seis datos con ruido de varianza 0.05. La reproducción recorre $l$ de 0.1 a 10 en pasos iguales de $\log_{10} l$.

Con $l = 0.1$ la media vale casi 0 salvo justo en los datos y la verosimilitud marginal es $-7.093$. El máximo de la rejilla está en $l = 1.259$, con $-6.918$, donde la curva pasa suavemente por los puntos. Desde $l = 2$ la curva se aplana, ya no puede subir y bajar, y la verosimilitud cae hasta $-29.69$ en $l = 10$.

## Ejemplo

Para los seis datos de la visualización, con $\sigma_f^2 = 1$ y $\sigma_n^2 = 0.05$, se descompone la log verosimilitud marginal en sus dos términos; la constante vale $-3\log 2\pi = -5.514$.

1. $l = 0.1$: ajuste $-1.433$, complejidad $-0.146$, total $-7.093$. El modelo trata los datos como ruido independiente.
2. $l = 1.259$: ajuste $-1.982$, complejidad $0.577$, total $-6.918$. El ajuste empeora un poco, pero el modelo concentra su probabilidad en funciones suaves y gana más en el término de complejidad.
3. $l = 3.981$: ajuste $-20.389$, complejidad $4.067$, total $-21.835$. Un modelo tan rígido no puede explicar que los datos cambien de signo.

:::figura[Datos que siguen una curva lenta, del seno de x/2: el máximo de la rejilla se mueve a l = 3.981, con log verosimilitud -3.163; los datos piden una escala larga.]{componente="GaussianProcessViz"}
```yaml
modo: hiperparametros
puntos:
  - [-4, -0.91]
  - [-2.5, -0.95]
  - [-1, -0.48]
  - [0.5, 0.25]
  - [2, 0.84]
  - [3.5, 0.98]
ruido: 0.05
```
:::

## Propiedades

- **Equilibrio automático:** el término de ajuste premia explicar los datos y el de complejidad penaliza repartir probabilidad entre demasiados conjuntos de datos.
- **Escala corta:** con $l$ pequeño, la media vuelve a cero entre las observaciones porque los valores en puntos distintos casi no están correlacionados.

:::figura[Las seis observaciones con escala 0.3 y ruido 0.01: entre los puntos la media regresa casi a 0 y la desviación sube a 0.998; en x = 0 la media es -0.046 con desviación 0.969.]{componente="GaussianProcessViz"}
```yaml
modo: regresion
puntos:
  - [-4, -0.8]
  - [-2.5, 0.6]
  - [-1, 0.9]
  - [0.5, -0.2]
  - [2, -1]
  - [3.5, 0.4]
escala: 0.3
```
:::

- **Óptimos locales:** la verosimilitud marginal puede tener varios máximos, por ejemplo uno que explica los datos como señal suave y otro como ruido; conviene probar varios puntos de partida.
- **Alternativa bayesiana completa:** en lugar de un máximo se puede poner un prior sobre $\boldsymbol{\theta}$ e integrarlo, por ejemplo con métodos de Monte Carlo.

## Errores comunes

- **Confiar en un máximo bien definido con mucho ruido.** Cuando el ruido es grande respecto de la señal, la curva es casi plana y la escala elegida es poco confiable.

:::figura[Los mismos seis datos con ruido de varianza 0.5: la log verosimilitud marginal varía solo entre -7.62 y -8.24 en todo el recorrido; el máximo, en l = 1.585, apenas se distingue.]{componente="GaussianProcessViz"}
```yaml
modo: hiperparametros
puntos:
  - [-4, -0.8]
  - [-2.5, 0.6]
  - [-1, 0.9]
  - [0.5, -0.2]
  - [2, -1]
  - [3.5, 0.4]
ruido: 0.5
```
:::

- **Elegir hiperparámetros minimizando el error de entrenamiento.** Con ruido fijo pequeño y escala muy corta la media pasa por todos los puntos; el error de entrenamiento no ve el sobreajuste, la verosimilitud marginal sí.
- **Comparar verosimilitudes marginales de conjuntos de datos distintos.** Solo tiene sentido comparar modelos sobre los mismos datos.

## Conexiones

Ajusta las [[funciones-de-covarianza-para-procesos-gaussianos]] de la [[regresion-con-procesos-gaussianos]]. Es una aplicación de la idea de verosimilitud marginal de la estadística bayesiana y comparte con la [[longitud-minima-de-descripcion]] el equilibrio entre ajuste y complejidad. Su cálculo usa la [[descomposicion-de-cholesky]].

## Formulario

:::formula[Log verosimilitud marginal]
$$
\log p(\mathbf{y} \mid \boldsymbol{\theta}) = -\tfrac{1}{2}\mathbf{y}^\top\mathbf{K}_y^{-1}\mathbf{y} - \tfrac{1}{2}\log|\mathbf{K}_y| - \tfrac{n}{2}\log 2\pi
$$

- $\boldsymbol{\theta}$: hiperparámetros; $\mathbf{K}_y$: covarianza de las observaciones; $\mathbf{y}$: datos; $n$: número de datos.
:::

:::formula[Estimador de tipo II]
$$
\hat{\boldsymbol{\theta}} = \arg\max_{\boldsymbol{\theta}} \log p(\mathbf{y} \mid \boldsymbol{\theta})
$$

- $\hat{\boldsymbol{\theta}}$: hiperparámetros elegidos; se maximiza con gradiente.
:::

:::formula[Gradiente]
$$
\frac{\partial}{\partial\theta_j}\log p(\mathbf{y} \mid \boldsymbol{\theta}) = \tfrac{1}{2}\operatorname{tr}\Big((\boldsymbol{\alpha}\boldsymbol{\alpha}^\top - \mathbf{K}_y^{-1})\frac{\partial\mathbf{K}_y}{\partial\theta_j}\Big), \qquad \boldsymbol{\alpha} = \mathbf{K}_y^{-1}\mathbf{y}
$$

- $\theta_j$: hiperparámetro; $\operatorname{tr}$: traza; $\boldsymbol{\alpha}$: vector auxiliar.
:::
