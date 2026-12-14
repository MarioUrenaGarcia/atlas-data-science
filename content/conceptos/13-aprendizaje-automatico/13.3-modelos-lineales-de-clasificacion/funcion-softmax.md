---
id: funcion-softmax
titulo: Función softmax
titulo_en: Softmax function
alias:
  - softmax
  - regresión logística multinomial
  - exponencial normalizada
modulo: 13
submodulo: '13.3'
orden: 4
nivel: intermedio
prerrequisitos:
  - regresion-logistica-como-clasificador
etiquetas:
  - clasificación multiclase
  - probabilidad
  - modelos lineales
  - redes neuronales
resumen: >
  Función que convierte un vector de puntajes en probabilidades positivas que suman uno, exponenciando y
  normalizando. Con puntajes lineales da la regresión logística multinomial.
formula: '\operatorname{softmax}(\mathbf{z})_k = \frac{e^{z_k}}{\sum_{j=1}^{K} e^{z_j}}, \qquad P(Y = k \mid \mathbf{x}) = \operatorname{softmax}\big(\mathbf{W}\tilde{\mathbf{x}}\big)_k'
visualizacion:
  componente: LinearClassifierLab
  parametros:
    modo: softmax
    clases: 3
    temperatura: 1
    dispersion: 1
    puntos: 120
referencias:
  - clave: bishop
  - clave: goodfellow
  - clave: murphy
publicado: true
---

## Intuición

Un sistema de visión debe decidir si una imagen muestra un gato, un perro o un ave. Para cada clase calcula un puntaje: qué tanto se parece la imagen a esa clase. Los puntajes pueden ser cualquier número real, positivos o negativos, y no suman nada en particular. La función softmax los convierte en probabilidades: exponencia cada puntaje, lo que lo vuelve positivo, y divide entre la suma, lo que hace que todo sume uno.

La exponencial exagera las diferencias. Si un puntaje supera a los demás por 2 unidades, su probabilidad es unas $e^2 \approx 7.4$ veces mayor. Por eso se llama softmax: es una versión suave del máximo, que da casi toda la probabilidad al mayor puntaje sin desaparecer a los demás. Dividir los puntajes entre una temperatura antes de aplicarla controla qué tan suave es: temperatura baja acerca la softmax al máximo duro y temperatura alta la acerca a una distribución uniforme.

Con un puntaje lineal por clase se obtiene la regresión logística multinomial, cuya frontera entre cada par de clases es una recta.

## Definición

:::definicion[Función softmax]
Para $\mathbf{z} = (z_1, \dots, z_K) \in \mathbb{R}^K$ y temperatura $T > 0$,
$$
\operatorname{softmax}_T(\mathbf{z})_k = \frac{e^{z_k / T}}{\sum_{j=1}^{K} e^{z_j / T}}, \qquad k = 1, \dots, K.
$$
En la regresión logística multinomial, $z_k = \tilde{\mathbf{w}}_k^\top \tilde{\mathbf{x}}$ y los pesos minimizan la entropía cruzada $-\frac{1}{n}\sum_i \log P(Y = y_i \mid \mathbf{x}_i)$.
:::

Las salidas son positivas y suman 1; no cambian si se suma la misma constante a todos los puntajes, por lo que en la práctica se resta el máximo antes de exponenciar para evitar desbordamientos. Con $K = 2$, $\operatorname{softmax}(\mathbf{z})_1 = \sigma(z_1 - z_2)$, la sigmoide de la regresión logística.

:::nota[Qué significa cada símbolo]
- $\mathbf{z}$: vector de puntajes, uno por clase; $z_k$: puntaje de la clase $k$.
- $K$: número de clases.
- $T$: temperatura; $T = 1$ es la softmax usual.
- $\tilde{\mathbf{w}}_k$: pesos aumentados de la clase $k$; $\mathbf{W}$: matriz con esos pesos por renglón.
- $\tilde{\mathbf{x}}$: variables con un 1 al inicio.
- $\sigma$: función sigmoide.
:::

## Cómo usar la visualización

Se entrena una regresión logística multinomial sobre tres o cuatro grupos de puntos, un paso de descenso de gradiente por paso de la animación. El fondo muestra la clase más probable, más intensa donde su probabilidad es mayor; los puntos con anillo están mal clasificados. El punto marcado con un círculo grande es el que se analiza: el panel muestra sus puntajes y sus probabilidades, y las barras comparan la softmax con la temperatura elegida contra la de temperatura 1.

Se controlan la temperatura y la dispersión de los grupos.

Experimentos sugeridos:

- Con temperatura 1, observa que las probabilidades del punto marcado suman 1 en todo momento.
- Baja la temperatura a 0.2 y observa que casi toda la probabilidad se va a la clase de mayor puntaje.
- Sube la dispersión y observa que las regiones se vuelven más tenues: el modelo está menos seguro.

## Ejemplo

Los puntajes de una imagen son $\mathbf{z} = (2, 1, 0.1)$ para gato, perro y ave.

1. Exponenciales: $e^2 = 7.389$, $e^1 = 2.718$, $e^{0.1} = 1.105$; suma $11.212$.
2. Probabilidades: $(0.659, 0.242, 0.099)$.
3. Con temperatura $T = 0.5$, los puntajes se duplican y las probabilidades son $(0.864, 0.117, 0.019)$.
4. Con $T = 2$, se reducen a la mitad y las probabilidades son $(0.502, 0.304, 0.194)$.
5. Si la imagen es un gato, la pérdida de entropía cruzada es $-\log 0.659 = 0.417$.

:::figura[El ejemplo con tres clases: durante el entrenamiento las regiones se definen y las probabilidades del punto marcado se concentran en una clase, sumando siempre 1.]{componente="LinearClassifierLab"}
```yaml
modo: softmax
clases: 3
temperatura: 1
dispersion: 1
puntos: 120
```
:::

## Propiedades

- **Invariancia a traslaciones.** $\operatorname{softmax}(\mathbf{z} + c\mathbf{1}) = \operatorname{softmax}(\mathbf{z})$.
- **Límites de temperatura.** Con $T \to 0$ se concentra en el máximo; con $T \to \infty$ tiende a la uniforme $1/K$.
- **Fronteras lineales.** Entre las clases $k$ y $j$, la frontera es $(\tilde{\mathbf{w}}_k - \tilde{\mathbf{w}}_j)^\top \tilde{\mathbf{x}} = 0$.
- **Gradiente simple.** La derivada de la entropía cruzada respecto a $z_k$ es $p_k - \mathbf{1}\{y = k\}$.

:::figura[Propiedad de temperatura baja: con T = 0.3, las probabilidades del punto marcado se concentran mucho más que con temperatura 1.]{componente="LinearClassifierLab"}
```yaml
modo: softmax
clases: 4
temperatura: 0.3
dispersion: 1
puntos: 160
```
:::

## Errores comunes

- **Exponenciar sin restar el máximo.** Con puntajes grandes, $e^{z}$ se desborda; restar $\max_j z_j$ no cambia el resultado y lo evita.
- **Interpretar las probabilidades como confianza calibrada.** Una softmax puede dar 0.99 a una clase equivocada, sobre todo con temperatura baja o con datos distintos a los de entrenamiento.
- **Aplicar sigmoides independientes en lugar de softmax para clases excluyentes.** Las sigmoides no suman uno y no compiten entre sí.

:::figura[Error común: leer las probabilidades como confianza calibrada. Con T = 4 las probabilidades del punto marcado quedan cerca de la uniforme, aunque la clase de mayor puntaje es la misma que con T = 1: la temperatura cambia la confianza aparente, no la predicción.]{componente="LinearClassifierLab"}
```yaml
modo: softmax
clases: 3
temperatura: 4
dispersion: 2
puntos: 120
```
:::

## Conexiones

Generaliza la [[regresion-logistica-como-clasificador|regresión logística]] y la [[funcion-sigmoide-y-funcion-softplus|sigmoide]] a $K$ clases, y se entrena con la [[entropia-cruzada]]. Es la alternativa directa a la [[clasificacion-uno-contra-todos-y-uno-contra-uno|clasificación uno contra todos]], y su frontera entre pares de clases es una [[frontera-de-decision-lineal]].

## Formulario

:::formula[Softmax con temperatura]
$$
\operatorname{softmax}_T(\mathbf{z})_k = \frac{e^{z_k / T}}{\sum_{j=1}^{K} e^{z_j / T}}
$$

- $z_k$: puntaje de la clase $k$; $K$: número de clases; $T$: temperatura.
:::

:::formula[Regresión logística multinomial]
$$
P(Y = k \mid \mathbf{x}) = \frac{e^{\tilde{\mathbf{w}}_k^\top \tilde{\mathbf{x}}}}{\sum_{j=1}^{K} e^{\tilde{\mathbf{w}}_j^\top \tilde{\mathbf{x}}}}
$$

- $\tilde{\mathbf{w}}_k$: pesos de la clase $k$; $\tilde{\mathbf{x}}$: variables aumentadas.
:::

:::formula[Entropía cruzada multiclase]
$$
L = -\frac{1}{n}\sum_{i=1}^{n} \log P(Y = y_i \mid \mathbf{x}_i)
$$

- $y_i$: clase observada del caso $i$; $n$: casos.
:::

:::formula[Gradiente respecto a los puntajes]
$$
\frac{\partial L_i}{\partial z_k} = p_k - \mathbf{1}\{y_i = k\}
$$

- $p_k$: probabilidad predicha de la clase $k$; $\mathbf{1}\{\cdot\}$: indicadora.
:::
