---
id: frontera-de-decision-lineal
titulo: Frontera de decisión lineal
titulo_en: Linear decision boundary
alias:
  - hiperplano separador
  - frontera lineal
  - umbral de decisión
modulo: 13
submodulo: '13.3'
orden: 6
nivel: basico
prerrequisitos:
  - regresion-logistica-como-clasificador
  - matriz-de-confusion
etiquetas:
  - clasificación
  - geometría
  - umbral de decisión
  - modelos lineales
resumen: >
  Conjunto de puntos donde el puntaje lineal de un clasificador iguala un nivel fijo. Es una recta, plano o
  hiperplano perpendicular al vector de pesos; cambiar el umbral la desplaza en paralelo.
formula: '\{\mathbf{x} : w_0 + \mathbf{w}^\top \mathbf{x} = c\}, \qquad \text{dist}(\mathbf{x}) = \frac{w_0 + \mathbf{w}^\top \mathbf{x} - c}{\|\mathbf{w}\|}'
visualizacion:
  componente: LinearClassifierLab
  parametros:
    modo: frontera
    umbral: 0.5
    separacion: 2.5
    puntos: 80
referencias:
  - clave: hastie-esl
  - clave: james-isl
publicado: true
---

## Intuición

Todo clasificador lineal, sea un perceptrón, una regresión logística o una máquina de vectores de soporte, decide con el mismo mecanismo geométrico: calcula un puntaje que es una función lineal de las variables y lo compara con un nivel. Los puntos donde el puntaje iguala exactamente el nivel forman la frontera, una recta en el plano.

El vector de pesos tiene un papel concreto: es perpendicular a la frontera y apunta hacia la clase positiva. Su dirección fija la orientación de la recta y su tamaño indica qué tan rápido cambia el puntaje al alejarse de ella. El sesgo y el nivel fijan su posición. Así, cambiar el umbral de probabilidad de una regresión logística no gira la frontera: la desplaza en paralelo, y con ella cambia el equilibrio entre falsos positivos y falsos negativos.

Esta geometría explica qué pueden y qué no pueden hacer los modelos lineales: separan bien grupos que quedan a lados opuestos de una recta, pero no un grupo rodeado por otro.

## Definición

:::definicion[Frontera de decisión lineal]
Un clasificador lineal asigna la clase positiva si $w_0 + \mathbf{w}^\top \mathbf{x} \ge c$. Su frontera de decisión es el hiperplano
$$
H = \{\mathbf{x} \in \mathbb{R}^d : w_0 + \mathbf{w}^\top \mathbf{x} = c\}.
$$
El vector $\mathbf{w}$ es normal a $H$ y la distancia con signo de un punto a $H$ es $(w_0 + \mathbf{w}^\top \mathbf{x} - c)/\|\mathbf{w}\|$.
:::

En la regresión logística con umbral de probabilidad $t$, el nivel es $c = \log\frac{t}{1 - t}$, y pasar de $t = 1/2$ a otro umbral desplaza la frontera una distancia $c/\|\mathbf{w}\|$ en la dirección de $\mathbf{w}$.

:::nota[Qué significa cada símbolo]
- $\mathbf{x} \in \mathbb{R}^d$: punto con $d$ variables.
- $w_0$: sesgo; $\mathbf{w}$: vector de pesos, normal a la frontera.
- $c$: nivel del puntaje que separa las clases.
- $H$: frontera de decisión.
- $\|\mathbf{w}\|$: norma euclidiana de $\mathbf{w}$.
- $t$: umbral de probabilidad; $\log\frac{t}{1 - t}$: su logit.
:::

## Cómo usar la visualización

Se ajusta una regresión logística y se dibuja su frontera para un umbral de probabilidad. La animación sube el umbral desde 0.05 hasta el elegido, y la frontera se desplaza en paralelo a la de umbral 1/2, que queda punteada. La flecha es el vector normal $(w_1, w_2)$, que apunta hacia la clase 1. Los puntos con anillo son errores. El panel muestra el nivel del puntaje, el desplazamiento, la matriz de confusión resumida y la precisión y sensibilidad.

Se controlan el umbral y la separación entre las clases.

Experimentos sugeridos:

- Con umbral 0.5, verifica que la flecha es perpendicular a la frontera.
- Sube el umbral a 0.9 y observa que la frontera se aleja hacia la clase 1: suben la precisión y bajan los verdaderos positivos.
- Baja el umbral a 0.1 y observa el efecto contrario: sube la sensibilidad y aumentan los falsos positivos.

## Ejemplo

Un clasificador con $w_0 = -3$, $w_1 = 1$ y $w_2 = 2$.

1. Frontera con nivel 0: $x_1 + 2x_2 = 3$, que corta los ejes en $(3, 0)$ y $(0, 1.5)$.
2. Vector normal: $(1, 2)$, con norma $\sqrt{5} = 2.236$.
3. Distancia del origen a la frontera: $(0 - 3)/2.236 = -1.342$; el origen está del lado negativo.
4. Con umbral de probabilidad $t = 0.8$: nivel $\log 4 = 1.386$ y frontera $x_1 + 2x_2 = 4.386$.
5. Desplazamiento: $1.386/2.236 = 0.62$ unidades en la dirección de $(1, 2)$, hacia la clase positiva.

:::figura[El ejemplo de la frontera con umbral 0.8: la recta se desplaza en paralelo a la de umbral 1/2, hacia la clase 1, y suben la precisión y los falsos negativos.]{componente="LinearClassifierLab"}
```yaml
modo: frontera
umbral: 0.8
separacion: 2.5
puntos: 80
```
:::

## Propiedades

- **Perpendicularidad.** El vector de pesos es normal a la frontera.
- **Desplazamiento paralelo.** Cambiar el nivel o el umbral mueve la frontera sin girarla.
- **Escala de los pesos.** Multiplicar $(w_0, \mathbf{w}, c)$ por una constante positiva deja la frontera igual.
- **Regiones convexas.** Cada clase ocupa un semiespacio, un conjunto convexo; un clasificador lineal no puede encerrar una clase dentro de otra.

:::figura[Propiedad de desplazamiento paralelo con umbral bajo: con t = 0.2 la frontera se mueve hacia la clase 0 y casi no quedan falsos negativos.]{componente="LinearClassifierLab"}
```yaml
modo: frontera
umbral: 0.2
separacion: 2.5
puntos: 80
```
:::

## Errores comunes

- **Creer que cambiar el umbral gira la frontera.** Solo la desplaza; para girarla hay que cambiar los pesos.
- **Leer la magnitud de los pesos como importancia sin escalar las variables.** El peso depende de las unidades de cada variable.
- **Usar fronteras lineales con clases que se rodean.** Si una clase está dentro de otra, ninguna recta las separa; hacen falta variables transformadas o modelos no lineales.

:::figura[Error común: buscar una frontera lineal con clases muy traslapadas. Con separación 0.5 ningún umbral evita muchos errores.]{componente="LinearClassifierLab"}
```yaml
modo: frontera
umbral: 0.5
separacion: 0.5
puntos: 80
```
:::

## Conexiones

Es la geometría común del [[perceptron]] y de la [[regresion-logistica-como-clasificador|regresión logística]], con el vector de pesos como normal en el sentido del [[producto-punto]]. Mover el umbral cambia la [[matriz-de-confusion]] y recorre la [[area-bajo-la-curva-roc-auc|curva ROC]]. Con varias clases, las fronteras entre pares aparecen en la [[funcion-softmax]] y en la [[clasificacion-uno-contra-todos-y-uno-contra-uno]].

## Formulario

:::formula[Frontera de decisión]
$$
w_0 + \mathbf{w}^\top \mathbf{x} = c
$$

- $w_0$: sesgo; $\mathbf{w}$: pesos; $c$: nivel.
:::

:::formula[Distancia con signo]
$$
\text{dist}(\mathbf{x}) = \frac{w_0 + \mathbf{w}^\top \mathbf{x} - c}{\|\mathbf{w}\|}
$$

- Positiva del lado de la clase 1 y negativa del otro.
:::

:::formula[Nivel para un umbral de probabilidad]
$$
c = \log\frac{t}{1 - t}
$$

- $t$: umbral de probabilidad de la regresión logística.
:::

:::formula[Desplazamiento por cambio de umbral]
$$
\Delta = \frac{\log\frac{t}{1 - t}}{\|\mathbf{w}\|}
$$

- Distancia que se mueve la frontera respecto a la de umbral 1/2, en la dirección de $\mathbf{w}$.
:::
