---
id: perceptron
titulo: Perceptrón
titulo_en: Perceptron
alias:
  - perceptrón de Rosenblatt
  - neurona lineal con umbral
modulo: 13
submodulo: '13.3'
orden: 1
nivel: basico
prerrequisitos:
  - producto-punto
  - clasificacion-vs-regresion
etiquetas:
  - clasificación
  - modelos lineales
  - frontera de decisión
  - redes neuronales
resumen: >
  Clasificador binario que calcula una suma ponderada de las variables más un sesgo y asigna la clase según
  su signo. Su frontera de decisión es una recta, un plano o un hiperplano.
formula: '\hat{y} = \operatorname{signo}\big(w_0 + \mathbf{w}^\top \mathbf{x}\big) = \operatorname{signo}\big(w_0 + w_1 x_1 + \dots + w_d x_d\big)'
visualizacion:
  componente: LinearClassifierLab
  parametros:
    modo: perceptron
    separacion: 4
    tasa: 1
    puntos: 50
referencias:
  - clave: bishop
  - clave: hastie-esl
publicado: true
---

## Intuición

Un banco quiere decidir si aprueba un crédito a partir de dos datos del solicitante: su ingreso y su nivel de deuda. Una regla sencilla le da un peso a cada dato, suma los productos, agrega una constante y aprueba si el resultado es positivo. Esa regla es un perceptrón: una suma ponderada seguida de un umbral.

Geométricamente, los puntos donde la suma vale exactamente cero forman una recta en el plano de ingreso y deuda. Todos los solicitantes de un lado de la recta se aprueban y todos los del otro se rechazan. Cambiar los pesos gira la recta y cambiar la constante la desplaza. Por eso el perceptrón solo puede separar clases que se puedan separar con una recta, o con un plano o hiperplano si hay más variables.

El perceptrón, propuesto por Rosenblatt en 1958, es el modelo más simple de neurona artificial: recibe entradas, las pondera, las suma y se activa si la suma supera un umbral. Las redes neuronales modernas apilan muchas unidades parecidas con activaciones suaves.

## Definición

:::definicion[Perceptrón]
Para un vector de variables $\mathbf{x} = (x_1, \dots, x_d)$, el perceptrón con pesos $\mathbf{w} = (w_1, \dots, w_d)$ y sesgo $w_0$ predice
$$
\hat{y} = \operatorname{signo}\big(w_0 + \mathbf{w}^\top \mathbf{x}\big) \in \{-1, +1\}.
$$
Con el vector aumentado $\tilde{\mathbf{x}} = (1, x_1, \dots, x_d)$ y $\tilde{\mathbf{w}} = (w_0, w_1, \dots, w_d)$, la regla es $\hat{y} = \operatorname{signo}(\tilde{\mathbf{w}}^\top \tilde{\mathbf{x}})$.
:::

La frontera de decisión es el hiperplano $w_0 + \mathbf{w}^\top \mathbf{x} = 0$, perpendicular al vector $\mathbf{w}$. Un conjunto de datos es linealmente separable si existe un perceptrón que clasifica todos sus puntos correctamente.

:::nota[Qué significa cada símbolo]
- $\mathbf{x}$: vector de variables de un caso; $x_j$: variable $j$; $d$: número de variables.
- $\mathbf{w}$: vector de pesos; $w_j$: peso de la variable $j$.
- $w_0$: sesgo, que desplaza la frontera.
- $\tilde{\mathbf{x}}$, $\tilde{\mathbf{w}}$: vectores aumentados con un 1 y con el sesgo.
- $\operatorname{signo}$: función que vale $+1$ para argumentos positivos y $-1$ para negativos.
- $\hat{y}$: clase predicha, $+1$ o $-1$.
:::

## Cómo usar la visualización

Se muestran dos clases de puntos en el plano y la frontera del perceptrón, que separa una región de cada color. La animación aplica la regla de aprendizaje: en cada paso, un punto mal clasificado se agranda, la frontera anterior queda punteada y la nueva aparece sólida. Los puntos con anillo son los que todavía están mal clasificados. A la derecha se traza cuántos errores quedan después de cada actualización.

Se controlan la separación entre las clases, la tasa de aprendizaje y el número de puntos.

Experimentos sugeridos:

- Con separación 5, observa que en pocas actualizaciones la frontera separa todas las clases.
- Baja la separación a 1 y observa que las clases se traslapan y la frontera nunca deja de moverse.
- Sigue el vector de pesos en el panel y comprueba que la frontera es perpendicular a $(w_1, w_2)$.

## Ejemplo

Un perceptrón para créditos usa $x_1$ = ingreso mensual en miles de pesos y $x_2$ = deuda en miles, con pesos $w_0 = -10$, $w_1 = 1$, $w_2 = -2$.

1. Solicitante A: ingreso 30, deuda 5. Puntaje: $-10 + 30 - 10 = 10 > 0$; se aprueba.
2. Solicitante B: ingreso 20, deuda 8. Puntaje: $-10 + 20 - 16 = -6 < 0$; se rechaza.
3. Frontera: $-10 + x_1 - 2x_2 = 0$, es decir, $x_2 = (x_1 - 10)/2$. Con ingreso 30, la deuda máxima aprobada es 10.
4. Vector normal: $(1, -2)$; aumentar el ingreso acerca a la aprobación y aumentar la deuda aleja.
5. Distancia de A a la frontera: $10/\sqrt{1^2 + 2^2} = 4.47$ unidades.

:::figura[El ejemplo de dos grupos bien separados: el perceptrón encuentra en pocas actualizaciones una recta que deja cada clase de un lado.]{componente="LinearClassifierLab"}
```yaml
modo: perceptron
separacion: 5
tasa: 1
puntos: 40
```
:::

## Propiedades

- **Frontera lineal.** La región de cada clase es un semiplano o semiespacio.
- **Invariancia a la escala de los pesos.** Multiplicar $\tilde{\mathbf{w}}$ por una constante positiva no cambia ninguna predicción.
- **Separabilidad.** Si los datos son linealmente separables, existe una infinidad de perceptrones que los separan.
- **Limitación.** No puede representar fronteras no lineales: el ejemplo clásico es el o exclusivo, cuyos cuatro puntos no se separan con una recta.

:::figura[Propiedad de la separabilidad: con más puntos y grupos muy separados, el perceptrón sigue encontrando una recta sin errores.]{componente="LinearClassifierLab"}
```yaml
modo: perceptron
separacion: 6
tasa: 1
puntos: 120
```
:::

## Errores comunes

- **Olvidar el sesgo.** Sin $w_0$ la frontera pasa siempre por el origen y muchos problemas separables dejan de serlo.
- **Interpretar el puntaje como probabilidad.** El perceptrón solo da un signo; para probabilidades se usa la regresión logística.
- **Esperar que separe clases traslapadas.** Si los datos no son linealmente separables, ningún perceptrón los clasifica todos bien.

:::figura[Error común: clases traslapadas. Con separación 1, ninguna recta separa los dos grupos y siempre quedan puntos con anillo.]{componente="LinearClassifierLab"}
```yaml
modo: perceptron
separacion: 1
tasa: 1
puntos: 60
```
:::

## Conexiones

Su puntaje es un [[producto-punto]] y resuelve un problema de clasificación, como se distingue en [[clasificacion-vs-regresion]]. Se entrena con el [[algoritmo-de-aprendizaje-del-perceptron]], su frontera es una [[frontera-de-decision-lineal]] y la [[regresion-logistica-como-clasificador]] lo suaviza para dar probabilidades. Es la unidad básica del [[aprendizaje-supervisado]] con redes neuronales.

## Formulario

:::formula[Regla de decisión]
$$
\hat{y} = \operatorname{signo}\big(w_0 + \mathbf{w}^\top \mathbf{x}\big)
$$

- $w_0$: sesgo; $\mathbf{w}$: pesos; $\mathbf{x}$: variables.
- $\hat{y} \in \{-1, +1\}$: clase predicha.
:::

:::formula[Frontera de decisión]
$$
w_0 + w_1 x_1 + \dots + w_d x_d = 0
$$

- $w_j$: peso de la variable $x_j$; $d$: número de variables.
:::

:::formula[Distancia de un punto a la frontera]
$$
\text{dist}(\mathbf{x}) = \frac{|w_0 + \mathbf{w}^\top \mathbf{x}|}{\|\mathbf{w}\|}
$$

- $\|\mathbf{w}\|$: norma euclidiana del vector de pesos sin el sesgo.
:::
