---
id: disenos-optimos
titulo: Diseños óptimos (criterio D)
titulo_en: Optimal designs (D-optimality)
alias:
  - diseño D-óptimo
  - criterio D
  - intercambio de coordenadas
modulo: 5
submodulo: '5.2'
orden: 20
nivel: avanzado
prerrequisitos:
  - diseno-compuesto-central
relaciones:
  - tipo: relacionado
    id: problema-de-optimizacion
etiquetas:
  - matriz de información
  - determinante
  - diseño por computadora
  - optimización
resumen: >
  Diseños elegidos por computadora para un modelo y un número de corridas dados, maximizando el
  determinante de la matriz de información. Sirven cuando la región es irregular o el número de corridas
  no corresponde a un diseño clásico.
formula: '\max_{\mathbf{x}_1, \dots, \mathbf{x}_n} \left|\mathbf{X}^\top \mathbf{X}\right|'
visualizacion:
  componente: ResponseSurface
  parametros:
    modo: optimo-d
    modelo: cuadratico
    puntos:
      - [0, 0]
      - [0.5, 0]
      - [0, 0.5]
      - [-0.5, 0]
      - [0, -0.5]
      - [0.5, 0.5]
      - [-0.5, -0.5]
      - [0.5, -0.5]
      - [-0.5, 0.5]
    factores: [Dosis de fertilizante codificada, Densidad de siembra codificada]
referencias:
  - clave: montgomery-doe
    capitulo: '11'
  - clave: boyd
publicado: true
---

## Intuición

Un agrónomo tiene presupuesto para nueve parcelas y quiere ajustar un modelo cuadrático del rendimiento en función de la dosis de fertilizante y la densidad de siembra. ¿Dónde poner los nueve puntos? Si los amontona cerca del centro, las pendientes y curvaturas se estiman con poca precisión: es como querer medir la inclinación de una mesa con dos puntos casi juntos. Si los separa hacia los bordes, la palanca es mayor y las estimaciones mejoran.

Un **diseño óptimo** convierte esa intuición en un problema de optimización. Para un modelo dado, la precisión conjunta de todos los coeficientes depende de dónde se colocan las corridas a través de la matriz $\mathbf{X}^\top\mathbf{X}$; el **criterio D** elige los puntos que maximizan su determinante, que equivale a minimizar el volumen de la región de confianza de los coeficientes. Una computadora prueba mover cada punto a otra ubicación candidata y se queda con el cambio si el determinante crece, hasta que ningún cambio ayuda.

## Definición

:::definicion[Diseño D-óptimo]
Para un modelo lineal en los parámetros con vector de términos $\mathbf{f}(\mathbf{x})$ y $n$ corridas en los puntos $\mathbf{x}_1, \dots, \mathbf{x}_n$ de una región $\mathcal{R}$, la matriz del modelo $\mathbf{X}$ tiene filas $\mathbf{f}(\mathbf{x}_i)^\top$. Un diseño es **D-óptimo** si maximiza
$$
\left|\mathbf{X}^\top \mathbf{X}\right| \quad \text{sobre } \mathbf{x}_1, \dots, \mathbf{x}_n \in \mathcal{R}.
$$
:::

Como $\operatorname{Var}(\hat{\boldsymbol{\beta}}) = \sigma^2 (\mathbf{X}^\top\mathbf{X})^{-1}$, maximizar el determinante de la matriz de información equivale a minimizar el determinante de la matriz de covarianzas de los estimadores, proporcional al volumen al cuadrado del elipsoide de confianza. Para comparar diseños de distinto tamaño se usa la eficiencia por corrida $|\mathbf{X}^\top\mathbf{X}|^{1/p}/n$. En la práctica se buscan con algoritmos de intercambio: en cada paso se reemplaza una coordenada o un punto por el candidato que más aumenta el determinante.

:::nota[Qué significa cada símbolo]
- $\mathbf{x}_i$: punto de la corrida $i$ en unidades codificadas; $n$: número de corridas.
- $\mathcal{R}$: región en la que se pueden poner las corridas.
- $\mathbf{f}(\mathbf{x})$: términos del modelo en $\mathbf{x}$, por ejemplo $(1, x_1, x_2, x_1^2, x_2^2, x_1x_2)$.
- $\mathbf{X}$: matriz del modelo; $p$: número de parámetros.
- $|\mathbf{X}^\top\mathbf{X}|$: determinante de la matriz de información.
- $\hat{\boldsymbol{\beta}}$: vector de coeficientes estimados; $\sigma^2$: varianza del error.
:::

## Cómo usar la visualización

Los puntos amarillos son las corridas y se pueden arrastrar dentro del cuadrado $[-1, 1]^2$; el sombreado es la varianza escalada de la predicción en escala logarítmica (más oscuro, mayor). El encabezado da el determinante y la eficiencia por corrida. Al reproducir, el algoritmo de intercambio de coordenadas mueve una corrida por paso al nivel que más aumenta el determinante.

Experimentos sugeridos:

- Observa que las corridas se desplazan hacia las esquinas, los puntos medios de los lados y el centro.
- Cambia el modelo a primer orden y reinicia: el diseño óptimo coloca las corridas en las cuatro esquinas.
- Arrastra una corrida hacia el centro y observa cómo baja el determinante y crece la varianza en los bordes.

## Ejemplo

Para el modelo de primer orden $y = \beta_0 + \beta_1 x_1 + \beta_2 x_2$ con 4 corridas en $[-1, 1]^2$:

1. Con las cuatro esquinas, $\mathbf{X}^\top\mathbf{X} = \operatorname{diag}(4, 4, 4)$ y $|\mathbf{X}^\top\mathbf{X}| = 64$.
2. Con las corridas en $(\pm 0.5, \pm 0.5)$, $\mathbf{X}^\top\mathbf{X} = \operatorname{diag}(4, 1, 1)$ y $|\mathbf{X}^\top\mathbf{X}| = 4$: dieciséis veces menos información.
3. La varianza de $\hat{\beta}_1$ es $\sigma^2/4$ con las esquinas y $\sigma^2$ con los puntos interiores: el doble de error estándar.
4. Ningún diseño de 4 corridas en el cuadrado supera a las esquinas: el factorial $2^2$ es D-óptimo para este modelo.

:::figura[El ejemplo con el modelo de primer orden: partiendo de puntos interiores, el intercambio lleva las cuatro corridas a las esquinas y el determinante llega a 64.]{componente="ResponseSurface"}
```yaml
modo: optimo-d
modelo: lineal
puntos:
  - [0, 0]
  - [0.5, 0]
  - [0, 0.5]
  - [-0.5, -0.5]
```
:::

## Propiedades

- **Dependen del modelo:** el diseño óptimo para un modelo de primer orden no sirve para estimar curvatura.
- **Se adaptan a cualquier región y número de corridas**, incluidas restricciones como "la dosis alta no puede combinarse con la densidad alta".
- **Equivalencia de Kiefer y Wolfowitz:** un diseño continuo es D-óptimo si y solo si la varianza escalada de predicción no supera $p$ en la región, el criterio G.
- **No garantizan protección contra modelos equivocados**: concentran las corridas donde el modelo supuesto las aprovecha.

:::figura[Propiedad de comparación con un diseño clásico: el diseño compuesto central centrado en las caras (círculos punteados) es justo el diseño al que llega el intercambio para el modelo cuadrático: ambos tienen determinante 5184.]{componente="ResponseSurface"}
```yaml
modo: optimo-d
modelo: cuadratico
puntos:
  - [0.2, 0.1]
  - [0.5, -0.2]
  - [-0.3, 0.6]
  - [-0.6, -0.1]
  - [0.1, -0.7]
  - [0.7, 0.6]
  - [-0.5, -0.6]
  - [0.6, -0.6]
  - [-0.7, 0.4]
comparar:
  - [-1, -1]
  - [1, -1]
  - [-1, 1]
  - [1, 1]
  - [-1, 0]
  - [1, 0]
  - [0, -1]
  - [0, 1]
  - [0, 0]
```
:::

## Errores comunes

- **Elegir el modelo con poco cuidado**: si se supone un modelo de primer orden y la respuesta tiene curvatura, el diseño D-óptimo (solo esquinas) no permite detectarla.
- **Confiar en el primer resultado del algoritmo:** los algoritmos de intercambio pueden quedar en óptimos locales; se repiten desde varios puntos de partida.
- **Comparar determinantes de modelos distintos**, que no son comparables; se compara la eficiencia para el mismo modelo.

:::figura[Error de suponer un modelo de primer orden: el diseño D-óptimo para ese modelo pone las seis corridas en las esquinas y ninguna en el centro, así que no hay forma de ver si la respuesta se curva.]{componente="ResponseSurface"}
```yaml
modo: optimo-d
modelo: lineal
puntos:
  - [0, 0]
  - [0.5, 0]
  - [0, 0.5]
  - [-0.5, 0]
  - [0, -0.5]
  - [0.5, 0.5]
factores: [Dosis de fertilizante codificada, Densidad de siembra codificada]
```
:::

## Conexiones

Los diseños óptimos generalizan al [[diseno-compuesto-central]] cuando la región o el número de corridas no se ajustan a los diseños clásicos. Su criterio se basa en el [[determinante-como-factor-de-volumen|determinante]] de la matriz de información, y su búsqueda es un [[problema-de-optimizacion]] combinatorio que se resuelve con métodos de intercambio parecidos al [[descenso-por-coordenadas]].

## Formulario

:::formula[Criterio D]
$$
\max_{\mathbf{x}_1, \dots, \mathbf{x}_n \in \mathcal{R}} \left|\mathbf{X}^\top \mathbf{X}\right|
$$

- $\mathbf{x}_1, \dots, \mathbf{x}_n$: puntos de las $n$ corridas; $\mathcal{R}$: región experimental permitida.
- $\mathbf{X}$: matriz del modelo con filas $\mathbf{f}(\mathbf{x}_i)^\top$; $\mathbf{f}$: vector de términos del modelo; $\top$: transpuesta.
- $\left|\cdot\right|$: determinante; el diseño D-óptimo lo hace máximo.
:::

:::formula[Covarianza de los coeficientes]
$$
\operatorname{Var}(\hat{\boldsymbol{\beta}}) = \sigma^2(\mathbf{X}^\top\mathbf{X})^{-1}
$$

- $\hat{\boldsymbol{\beta}}$: vector de coeficientes estimados por mínimos cuadrados.
- $\sigma^2$: varianza del error; $\mathbf{X}$: matriz del modelo; $^{-1}$: inversa.
:::

:::formula[Eficiencia por corrida]
$$
\frac{\left|\mathbf{X}^\top\mathbf{X}\right|^{1/p}}{n}
$$

- $\left|\mathbf{X}^\top\mathbf{X}\right|$: determinante de la matriz de información; $\mathbf{X}$: matriz del modelo.
- $p$: número de parámetros; $n$: número de corridas.
:::

:::formula[Varianza escalada de predicción]
$$
d(\mathbf{x}) = n\,\mathbf{f}(\mathbf{x})^\top(\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{f}(\mathbf{x})
$$

- $d(\mathbf{x})$: varianza de la predicción en $\mathbf{x}$, multiplicada por $n/\sigma^2$.
- $n$: corridas; $\mathbf{f}(\mathbf{x})$: términos del modelo en $\mathbf{x}$; $\mathbf{X}$: matriz del modelo.
- En un diseño D-óptimo continuo, $\max_{\mathbf{x} \in \mathcal{R}} d(\mathbf{x}) = p$, con $p$ parámetros y $\mathcal{R}$ la región experimental.
:::
