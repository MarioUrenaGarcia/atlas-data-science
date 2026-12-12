---
id: cargas-y-puntuaciones-de-componentes
titulo: Cargas y puntuaciones de componentes
titulo_en: Component loadings and scores
alias:
  - loadings
  - scores
  - coeficientes de las componentes
  - puntuaciones de componentes principales
modulo: 9
submodulo: '9.1'
orden: 6
nivel: intermedio
prerrequisitos:
  - analisis-de-componentes-principales
relaciones:
  - tipo: relacionado
    id: estandarizacion
  - tipo: relacionado
    id: matriz-de-correlacion
etiquetas:
  - interpretación
  - componentes principales
  - correlación
  - análisis multivariado
resumen: >
  Las cargas dicen cuánto pesa cada variable en cada componente y, con variables estandarizadas,
  su correlación con ella; las puntuaciones son los valores de las componentes para cada observación.
formula: 'z_{ik} = \sum_{j=1}^{p} v_{jk}\, x^{*}_{ij}, \qquad \ell_{jk} = v_{jk} \sqrt{\lambda_k}'
visualizacion:
  componente: MultivariateDataViz
  parametros:
    modo: cargas
    n: 100
    semilla: 4
    cargasModelo: [[0.9, 0.1], [0.8, 0.2], [0.7, 0], [0.1, 0.85], [0.2, 0.75]]
    nombres: [velocidad, salto, lanzamiento, resistencia, recuperación]
    contexto: Cinco pruebas físicas aplicadas a 100 estudiantes, con las calificaciones estandarizadas.
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

Una componente principal es una receta: toma cada variable, la multiplica por un peso y suma. Los pesos son los **coeficientes**, y dicen de qué está hecha la componente. Si en cinco pruebas físicas la primera componente da pesos parecidos y positivos a todas, mide algo como la condición física general; si la segunda da pesos positivos a resistencia y recuperación y negativos a velocidad, salto y lanzamiento, contrapone dos tipos de atleta.

Al aplicar la receta a una persona se obtiene su **puntuación**: su posición en la nueva escala. Un estudiante con todas las pruebas bajo el promedio tendrá una primera puntuación muy negativa; uno fuerte en resistencia pero débil en potencia tendrá una segunda puntuación alta.

Las **cargas** son los coeficientes reescalados por la desviación estándar de la componente. Con variables estandarizadas tienen una lectura directa: la carga de una variable en una componente es la correlación entre ambas. Una carga de 0.88 dice que la variable y la componente se mueven casi juntas.

## Definición

:::definicion[Coeficientes, puntuaciones y cargas]
Sean $\mathbf{v}_k = (v_{1k}, \dots, v_{pk})$ los vectores propios unitarios de la matriz de correlación $\mathbf{R}$, con valores propios $\lambda_1 \ge \dots \ge \lambda_p$, y sea $x^{*}_{ij} = (x_{ij} - \bar{x}_j)/s_j$ la variable $j$ estandarizada en la observación $i$.

- Los **coeficientes** de la componente $k$ son las entradas $v_{jk}$.
- La **puntuación** de la observación $i$ en la componente $k$ es $z_{ik} = \sum_{j=1}^{p} v_{jk}\, x^{*}_{ij}$.
- La **carga** de la variable $j$ en la componente $k$ es $\ell_{jk} = v_{jk} \sqrt{\lambda_k}$.
:::

Con variables estandarizadas, $\ell_{jk} = \operatorname{Corr}(X_j, Z_k)$, y por eso $-1 \le \ell_{jk} \le 1$. En forma matricial, con $\mathbf{X}^{*}$ la matriz de datos estandarizados, las puntuaciones son $\mathbf{Z} = \mathbf{X}^{*} \mathbf{V}$ y las cargas $\mathbf{L} = \mathbf{V} \boldsymbol{\Lambda}^{1/2}$.

:::nota[Qué significa cada símbolo]
- $\mathbf{R}$: matriz de correlación; $\lambda_k$: varianza de la componente $k$; $p$: número de variables.
- $\mathbf{v}_k$: vector propio unitario $k$; $v_{jk}$: su entrada $j$, el coeficiente de la variable $j$ en la componente $k$.
- $x_{ij}$: valor de la variable $j$ en la observación $i$; $\bar{x}_j$, $s_j$: media y desviación estándar de la variable $j$; $x^{*}_{ij}$: valor estandarizado.
- $z_{ik}$: puntuación de la observación $i$ en la componente $k$; $\ell_{jk}$: carga de la variable $j$ en la componente $k$.
- $X_j$: variable $j$; $Z_k$: componente $k$; $\operatorname{Corr}$: correlación.
- $\mathbf{X}^{*}$: matriz de datos estandarizados; $\mathbf{V}$: matriz de coeficientes; $\mathbf{Z}$: matriz de puntuaciones; $\mathbf{L}$: matriz de cargas; $\boldsymbol{\Lambda}^{1/2}$: diagonal con las $\sqrt{\lambda_k}$.
:::

## Cómo usar la visualización

Arriba están las matrices $\mathbf{V}$ de coeficientes y $\mathbf{L}$ de cargas de las dos primeras componentes, una fila por prueba, en azul las entradas positivas y en naranja las negativas. Abajo, el plano de puntuaciones. Al reproducir se calcula un estudiante a la vez: el encabezado escribe su primera puntuación término por término, con sus valores estandarizados, y el punto amarillo cae en su lugar del plano.

Con la semilla inicial, todas las cargas de CP1 son positivas, de 0.44 a 0.88, y CP2 separa resistencia y recuperación, con cargas 0.81 y 0.57, de las otras tres. Avanza al tercer estudiante: sus pruebas de potencia están muy bajo el promedio y su resistencia, arriba; observa que cae arriba a la izquierda, con puntuaciones $(-2.84,\ 2.23)$.

## Ejemplo

El primer estudiante tiene, estandarizadas, las calificaciones $\mathbf{x}^{*}_1 = (-0.92,\ -1.41,\ -1.98,\ -0.41,\ -1.17)$: está bajo el promedio en las cinco pruebas. Los coeficientes de CP1 son $\mathbf{v}_1 = (0.527,\ 0.539,\ 0.425,\ 0.267,\ 0.423)$ y $\lambda_1 = 2.69$.

1. Puntuación en CP1: $z_{11} = 0.527 \cdot (-0.92) + 0.539 \cdot (-1.41) + 0.425 \cdot (-1.98) + 0.267 \cdot (-0.41) + 0.423 \cdot (-1.17) = -2.69$.
2. Con $\mathbf{v}_2 = (-0.230,\ -0.146,\ -0.452,\ 0.697,\ 0.487)$, la puntuación en CP2 es $z_{12} = 0.46$: su déficit es algo mayor en potencia que en resistencia.
3. Carga de velocidad en CP1: $\ell_{11} = 0.527 \sqrt{2.69} = 0.527 \cdot 1.640 = 0.865$. La velocidad y la primera componente tienen correlación 0.865.
4. Carga de resistencia en CP1: $\ell_{41} = 0.267 \cdot 1.640 = 0.438$, menor: la primera componente refleja sobre todo la potencia.

:::figura[El ejemplo: el primer estudiante, con puntuaciones $(-2.69,\ 0.46)$, cae a la izquierda del plano porque está bajo el promedio en las cinco pruebas.]{componente="MultivariateDataViz"}
```yaml
modo: cargas
n: 100
semilla: 4
cargasModelo: [[0.9, 0.1], [0.8, 0.2], [0.7, 0], [0.1, 0.85], [0.2, 0.75]]
nombres: [velocidad, salto, lanzamiento, resistencia, recuperación]
contexto: Cada punto es un estudiante; el amarillo es el que se calcula en este paso.
```
:::

## Propiedades

- **Varianza de las puntuaciones:** la puntuación $z_{\cdot k}$ tiene media 0 y varianza $\lambda_k$, y las puntuaciones de componentes distintas no están correlacionadas.
- **Cargas como correlaciones:** con variables estandarizadas, $\ell_{jk} = \operatorname{Corr}(X_j, Z_k)$.
- **Comunalidad:** $\sum_{k=1}^{q} \ell_{jk}^2$ es la fracción de la varianza de la variable $j$ que explican las $q$ primeras componentes; con todas, vale 1.
- **Reconstrucción de la correlación:** $\mathbf{R} = \mathbf{L} \mathbf{L}^\top$; con solo $q$ columnas de $\mathbf{L}$ se obtiene una aproximación de $\mathbf{R}$.
- **Columnas de cargas:** la suma de cuadrados de la columna $k$ de $\mathbf{L}$ es $\lambda_k$.

:::figura[Con tres medidas estandarizadas, CP1 tiene cargas 0.94, 0.91 y 0.68 y resume las tres; CP2 contrapone $x_3$, con carga 0.73, a las otras dos. Las puntuaciones de CP1 tienen varianza 2.17 y las de CP2, 0.69.]{componente="MultivariateDataViz"}
```yaml
modo: cargas
n: 150
semilla: 1
covarianza: [[100, 9, 4], [9, 1.2, 0.3], [4, 0.3, 0.6]]
```
:::

## Errores comunes

- **Confundir coeficientes con cargas.** Los coeficientes $v_{jk}$ forman un vector unitario y sirven para calcular puntuaciones; las cargas $\ell_{jk}$ están escaladas por $\sqrt{\lambda_k}$ y se interpretan como correlaciones. Muchos programas llaman cargas a lo que aquí son coeficientes.
- **Leer las cargas como correlaciones sin estandarizar.** Con la matriz de covarianza, $v_{jk}\sqrt{\lambda_k}$ es una covarianza y puede pasar de 1: en la figura de abajo, la carga de $x_1$ en CP1 vale 1.18.
- **Interpretar el signo como un juicio.** Que una componente salga con signo positivo o negativo es arbitrario; lo que importa es el contraste entre las variables.
- **Interpretar componentes con cargas pequeñas en todo.** Si ninguna variable tiene carga grande en una componente, esa componente no tiene una lectura clara.

:::figura[Sin estandarizar, las cargas de CP1 son 1.18, 1.01 y 0.44: son covarianzas entre variable y componente, no correlaciones.]{componente="MultivariateDataViz"}
```yaml
modo: cargas
n: 150
semilla: 1
estandarizar: false
```
:::

## Conexiones

Los coeficientes son los vectores propios del [[analisis-de-componentes-principales]] aplicado a la [[matriz-de-correlacion]], es decir, a los datos tras la [[estandarizacion]]. Las cargas y las puntuaciones se dibujan juntas en el [[biplot]], y cuántas columnas interpretar lo dice la [[varianza-explicada-y-grafico-de-sedimentacion]]. En la [[pca-mediante-svd]], las puntuaciones son las columnas de $\mathbf{U}\mathbf{D}$.

## Formulario

:::formula[Puntuación]
$$
z_{ik} = \sum_{j=1}^{p} v_{jk}\, x^{*}_{ij}, \qquad \mathbf{Z} = \mathbf{X}^{*} \mathbf{V}
$$

- $z_{ik}$: puntuación de la observación $i$ en la componente $k$; $v_{jk}$: coeficiente de la variable $j$.
- $x^{*}_{ij}$: valor estandarizado; $\mathbf{X}^{*}$: datos estandarizados; $\mathbf{V}$: coeficientes; $\mathbf{Z}$: puntuaciones.
:::

:::formula[Estandarización]
$$
x^{*}_{ij} = \frac{x_{ij} - \bar{x}_j}{s_j}
$$

- $x_{ij}$: valor original; $\bar{x}_j$: media de la variable $j$; $s_j$: su desviación estándar.
:::

:::formula[Carga]
$$
\ell_{jk} = v_{jk} \sqrt{\lambda_k} = \operatorname{Corr}(X_j, Z_k), \qquad \mathbf{L} = \mathbf{V} \boldsymbol{\Lambda}^{1/2}
$$

- $\ell_{jk}$: carga de la variable $j$ en la componente $k$; $\lambda_k$: varianza de la componente.
- La igualdad con la correlación vale con variables estandarizadas.
:::

:::formula[Comunalidad]
$$
h_j^2 = \sum_{k=1}^{q} \ell_{jk}^2
$$

- $h_j^2$: fracción de la varianza de la variable $j$ explicada por las $q$ primeras componentes.
:::

:::formula[Reconstrucción de la correlación]
$$
\mathbf{R} = \mathbf{L} \mathbf{L}^\top, \qquad \sum_{j=1}^{p} \ell_{jk}^2 = \lambda_k
$$

- $\mathbf{R}$: matriz de correlación; $\mathbf{L}$: matriz de cargas con todas sus columnas.
:::
