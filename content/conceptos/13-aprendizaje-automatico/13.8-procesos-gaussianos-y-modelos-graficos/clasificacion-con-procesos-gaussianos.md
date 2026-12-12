---
id: clasificacion-con-procesos-gaussianos
titulo: Clasificación con procesos gaussianos
titulo_en: Gaussian process classification
alias:
  - GPC
  - aproximación de Laplace
  - clasificador gaussiano bayesiano
modulo: 13
submodulo: '13.8'
orden: 4
nivel: avanzado
prerrequisitos:
  - regresion-con-procesos-gaussianos
  - funcion-sigmoide-y-funcion-softplus
etiquetas:
  - procesos gaussianos
  - clasificación
  - aproximación de Laplace
  - incertidumbre
resumen: >
  Para clasificar se pone un proceso gaussiano sobre una función latente y la probabilidad de clase es
  su logística. La posterior no es gaussiana y se aproxima, por ejemplo con el método de Laplace.
formula: 'P(y = 1 \mid x_*) \approx \sigma\!\Big(\bar f_* \big/ \sqrt{1 + \pi\,\mathbb{V}[f_*]/8}\Big)'
visualizacion:
  componente: GaussianProcessViz
  parametros:
    modo: clasificacion
    puntos:
      - [-4, -1]
      - [3.5, 1]
      - [-2.5, -1]
      - [2, 1]
      - [-1, -1]
      - [0.8, 1]
    escala: 1.5
referencias:
  - clave: bishop
    capitulo: '6.4'
  - clave: murphy
publicado: true
---

## Intuición

Un médico quiere estimar la probabilidad de que un paciente tenga una enfermedad según una medición. En regresión con procesos gaussianos la función se observa con ruido normal, pero aquí solo se observa una etiqueta: sí o no. La solución es suponer una función oculta, la función latente, que puede tomar cualquier valor real, y convertirla en probabilidad con la función logística: valores latentes grandes dan probabilidad cercana a 1 y valores muy negativos, cercana a 0.

Se pone un proceso gaussiano sobre la función latente y las etiquetas la empujan hacia arriba o hacia abajo cerca de los datos. Como las etiquetas no son normales, la posterior de la función latente deja de ser gaussiana y no tiene fórmula cerrada. La aproximación de Laplace la reemplaza por una normal centrada en su moda. Lejos de los datos la función latente vuelve al prior y la probabilidad regresa a 1/2: el modelo sabe que no sabe.

## Definición

:::definicion[Clasificación con procesos gaussianos]
Con etiquetas $y_i \in \{-1, +1\}$ se supone $f \sim \mathcal{GP}(0, k)$ y $P(y_i = 1 \mid f_i) = \sigma(f_i)$, con $f_i = f(x_i)$ y $\sigma(z) = 1/(1 + e^{-z})$. La aproximación de Laplace usa
$$
q(\mathbf{f} \mid \mathbf{y}) = \mathcal{N}\big(\hat{\mathbf{f}}, (\mathbf{K}^{-1} + \mathbf{W})^{-1}\big), \qquad \mathbf{W} = -\nabla\nabla\log p(\mathbf{y} \mid \hat{\mathbf{f}}),
$$
donde $\hat{\mathbf{f}}$ es la moda de $p(\mathbf{f} \mid \mathbf{y})$, hallada con el método de Newton. En $x_*$ la función latente queda con media $\bar f_* = \mathbf{k}_*^\top \nabla\log p(\mathbf{y} \mid \hat{\mathbf{f}})$ y varianza $\mathbb{V}[f_*]$, y la probabilidad se aproxima con
$$
P(y_* = 1 \mid x_*) \approx \sigma\!\Big(\bar f_* \big/ \sqrt{1 + \pi\,\mathbb{V}[f_*]/8}\Big).
$$
:::

:::nota[Qué significa cada símbolo]
- $y_i$: etiqueta del dato $i$; $x_i$: su entrada.
- $f$: función latente; $f_i$: su valor en $x_i$; $\mathbf{f}$: vector de los $f_i$.
- $\sigma$: función logística.
- $k$: función de covarianza; $\mathbf{K}$: matriz de covarianzas entre los datos.
- $\hat{\mathbf{f}}$: moda de la posterior; $\mathbf{W}$: matriz diagonal con entradas $\sigma(\hat f_i)(1 - \sigma(\hat f_i))$.
- $q$: aproximación normal de la posterior.
- $x_*$: entrada nueva; $\mathbf{k}_*$: covarianzas con los datos; $\bar f_*$, $\mathbb{V}[f_*]$: media y varianza latentes en $x_*$.
:::

## Cómo usar la visualización

A la izquierda está la función latente con su banda de dos desviaciones; los puntos marcan las etiquetas. A la derecha, la probabilidad de la clase +1 y la línea punteada en 1/2. El núcleo es gaussiano con escala 1.5 y varianza 9. La reproducción empieza con dos puntos y agrega uno a la vez.

Con los seis puntos, la probabilidad baja a 0.183 en $x = -2.5$ y sube a 0.824 en $x = 2$; en $x = 0$, entre las dos clases, queda en 0.533. Más allá de los datos la banda latente se abre y la probabilidad regresa hacia 1/2. La moda se encuentra en 6 iteraciones de Newton.

## Ejemplo

En un punto nuevo la función latente tiene media $\bar f_* = 1.5$ y varianza $\mathbb{V}[f_*] = 2.25$.

1. Sin tomar en cuenta la incertidumbre, $\sigma(1.5) = 0.818$.
2. Con la corrección: $\sqrt{1 + \pi \cdot 2.25/8} = \sqrt{1.884} = 1.373$.
3. $P(y_* = 1) \approx \sigma(1.5/1.373) = \sigma(1.093) = 0.749$.
4. La incertidumbre sobre $f_*$ acerca la probabilidad a 1/2: promediar la logística sobre valores latentes dispersos da una probabilidad más moderada.

:::figura[Dos puntos de cada clase en los extremos, x = -4, -3, 3 y 4: cerca de ellos la probabilidad llega a 0.221 y 0.779, y en x = 0, lejos de todos, vale 0.500 exactamente.]{componente="GaussianProcessViz"}
```yaml
modo: clasificacion
puntos:
  - [-4, -1]
  - [-3, -1]
  - [3, 1]
  - [4, 1]
escala: 1.5
```
:::

## Propiedades

- **Concavidad:** con verosimilitud logística, $\log p(\mathbf{f} \mid \mathbf{y})$ es cóncava, así que la moda es única y Newton converge.
- **Regreso al prior:** lejos de los datos la media latente tiende a 0 y la probabilidad a 1/2.
- **Otras aproximaciones:** la propagación de expectativas y los métodos variacionales suelen aproximar mejor la posterior que Laplace, que subestima su asimetría.
- **Probabilidades moderadas:** la corrección $\sqrt{1 + \pi\mathbb{V}/8}$ evita probabilidades extremas donde la función latente es incierta.

## Errores comunes

- **Esperar probabilidades cercanas a 0 o 1 con pocos datos.** Con un solo punto de cada clase cerca y escala 1.5, la probabilidad no pasa de unos 0.8 aunque la frontera sea clara.
- **Leer 1/2 como "frontera entre las clases".** También vale 1/2 donde no hay información. Con clases que se traslapan, el modelo da 1/2 cerca del cruce por desacuerdo de los datos, no por ignorancia.

:::figura[Clases que se traslapan cerca de 0, con un punto de cada clase del lado contrario: la probabilidad en x = 0 sube y baja al agregar puntos, 0.366, 0.704, y termina en 0.500 con los ocho.]{componente="GaussianProcessViz"}
```yaml
modo: clasificacion
puntos:
  - [-3, -1]
  - [3, 1]
  - [-1, -1]
  - [1, 1]
  - [-0.5, 1]
  - [0.5, -1]
  - [-2, -1]
  - [2, 1]
escala: 1.5
```
:::

- **Aplicar las fórmulas de regresión a etiquetas 0 y 1.** Funciona como aproximación burda, pero da "probabilidades" fuera de $[0, 1]$ y no modela el ruido de las etiquetas.

## Conexiones

Extiende la [[regresion-con-procesos-gaussianos]] con la logística de [[funcion-sigmoide-y-funcion-softplus]]. La moda se encuentra con el [[metodo-de-newton]], y el resultado se compara con la regresión logística, que usa una función latente lineal en lugar de un proceso gaussiano.

## Formulario

:::formula[Verosimilitud logística]
$$
P(y_i \mid f_i) = \sigma(y_i f_i), \qquad \sigma(z) = \frac{1}{1 + e^{-z}}
$$

- $y_i \in \{-1, +1\}$: etiqueta; $f_i$: valor latente; $\sigma$: logística.
:::

:::formula[Aproximación de Laplace]
$$
q(\mathbf{f} \mid \mathbf{y}) = \mathcal{N}\big(\hat{\mathbf{f}}, (\mathbf{K}^{-1} + \mathbf{W})^{-1}\big)
$$

- $\hat{\mathbf{f}}$: moda; $\mathbf{K}$: covarianza previa; $\mathbf{W}$: curvatura de la log verosimilitud en la moda.
:::

:::formula[Probabilidad predictiva]
$$
P(y_* = 1 \mid x_*) \approx \sigma\Big(\frac{\bar f_*}{\sqrt{1 + \pi\,\mathbb{V}[f_*]/8}}\Big)
$$

- $\bar f_*$, $\mathbb{V}[f_*]$: media y varianza latentes en $x_*$; $\pi$: la constante pi.
:::
