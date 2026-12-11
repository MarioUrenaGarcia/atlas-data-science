---
id: metodologia-de-superficie-de-respuesta
titulo: Metodología de superficie de respuesta
titulo_en: Response surface methodology
alias:
  - RSM
  - ascenso más pronunciado
  - optimización experimental
modulo: 5
submodulo: '5.2'
orden: 18
nivel: avanzado
prerrequisitos:
  - disenos-factoriales
  - descenso-de-gradiente
  - condiciones-de-optimalidad-de-primer-y-segundo-orden
relaciones:
  - tipo: relacionado
    id: diseno-compuesto-central
etiquetas:
  - optimización
  - experimentación secuencial
  - modelos de segundo orden
  - procesos industriales
resumen: >
  Estrategia secuencial para encontrar las condiciones que optimizan una respuesta: se ajustan planos
  con diseños pequeños, se avanza en la dirección de mayor mejora y, cerca del óptimo, se ajusta un modelo
  cuadrático para localizarlo.
formula: '\hat{y} = b_0 + b_1 x_1 + b_2 x_2 \;\to\; \hat{y} = b_0 + \sum_i b_i x_i + \sum_i b_{ii} x_i^2 + b_{12}x_1x_2'
visualizacion:
  componente: ResponseSurface
  parametros:
    modo: ascenso
    factores:
      - nombre: Temperatura
        min: 100
        max: 200
        unidad: °C
      - nombre: Tiempo
        min: 10
        max: 70
        unidad: min
    optimo: [172, 48]
    maximo: 88
    curvatura: 6
    escala: [18, 12]
    inicio: [115, 20]
    paso: [5, 3]
    ruido: 0.4
    variable: Rendimiento
    unidad: '%'
referencias:
  - clave: montgomery-doe
    capitulo: '11'
publicado: true
---

## Intuición

Una planta produce un compuesto a 115 °C durante 20 minutos y obtiene un rendimiento modesto. Sospecha que hay mejores condiciones, pero no sabe dónde, y cada prueba cuesta. Es como buscar la cima de un cerro con niebla: no se ve la forma del terreno, pero se puede medir la altura donde uno está y en los puntos cercanos.

La **metodología de superficie de respuesta** organiza esa búsqueda en etapas. Primero, un diseño pequeño alrededor del punto actual (cuatro esquinas y el centro) estima un plano, como medir la pendiente del terreno. Después se camina cuesta arriba, en la dirección de mayor pendiente, midiendo cada cierto tramo, hasta que la altura deja de subir. Ahí se repite el diseño pequeño. Cuando el plano ya no indica ninguna dirección clara (la cima está cerca y el terreno se curva), se usa un diseño más rico que estima la curvatura con un modelo cuadrático, cuyo máximo da las condiciones óptimas.

## Definición

:::definicion[Metodología de superficie de respuesta]
Con factores en unidades codificadas $x_1, \dots, x_k$ (centrados en el punto actual y escalados por la mitad del rango del diseño), la respuesta se aproxima localmente por un **modelo de primer orden**
$$
\hat{y} = b_0 + \sum_{i=1}^{k} b_i x_i,
$$
ajustado con un diseño factorial $2^k$ con puntos centrales. La **trayectoria de ascenso más pronunciado** avanza desde el centro en la dirección $(b_1, \dots, b_k)$. Cerca del óptimo se ajusta un **modelo de segundo orden**
$$
\hat{y} = b_0 + \sum_{i} b_i x_i + \sum_{i} b_{ii} x_i^2 + \sum_{i<j} b_{ij} x_i x_j,
$$
cuyo punto estacionario, donde el gradiente es cero, estima el óptimo.
:::

La comparación entre la respuesta en el centro y el promedio de las esquinas es una prueba de curvatura: si la diferencia es grande frente a la pendiente, el modelo plano ya no basta. En notación matricial, $\hat{y} = b_0 + \mathbf{x}^\top \mathbf{b} + \mathbf{x}^\top \mathbf{B}\mathbf{x}$ y el punto estacionario es $\mathbf{x}_s = -\frac{1}{2}\mathbf{B}^{-1}\mathbf{b}$.

:::nota[Qué significa cada símbolo]
- $x_i$: factor $i$ en unidades codificadas; $k$: número de factores.
- $\hat{y}$: respuesta predicha por el modelo.
- $b_0$: ordenada en el centro; $b_i$: pendientes; $b_{ii}$: curvaturas; $b_{ij}$: interacciones.
- $\mathbf{x}$: vector de factores; $\mathbf{b}$: vector de pendientes.
- $\mathbf{B}$: matriz simétrica con $b_{ii}$ en la diagonal y $b_{ij}/2$ fuera de ella.
- $\mathbf{x}_s$: punto estacionario del modelo cuadrático.
:::

## Cómo usar la visualización

El mapa muestra la temperatura (horizontal) y el tiempo (vertical); el sombreado y las curvas de nivel son la superficie real, que en la práctica no se conoce. Al reproducir, cada etapa aparece en orden: un diseño de cuatro esquinas y centro (azul), los pasos sobre la trayectoria de ascenso (amarillo), un nuevo diseño donde la mejora se detuvo y, al final, los puntos axiales y centrales (verdes) y el óptimo estimado. El encabezado muestra el plano o el modelo cuadrático de cada etapa.

Experimentos sugeridos:

- Observa que la trayectoria es perpendicular a las curvas de nivel del lugar donde empieza.
- Apaga la superficie real para ver el problema como lo ve el experimentador: solo los puntos medidos.
- Cambia la semilla: el ruido cambia los planos ajustados, pero el óptimo estimado queda cerca del real.

## Ejemplo

En el primer diseño, con temperatura $115 \pm 5$ °C y tiempo $20 \pm 3$ min, las respuestas en las esquinas y el centro dan el plano $\hat{y} = 41.2 + 1.8\,x_1 + 1.1\,x_2$ en unidades codificadas.

1. Dirección de ascenso: $(1.8, 1.1)$ en unidades codificadas.
2. Un paso de una unidad codificada en $x_1$ corresponde a 5 °C; en esa dirección, $x_2$ avanza $1.1/1.8 = 0.61$ unidades, es decir $0.61 \cdot 3 = 1.8$ min.
3. Los puntos de la trayectoria son $(120, 21.8)$, $(125, 23.7)$, $(130, 25.5)$, ..., y se sigue mientras el rendimiento suba.
4. Cuando el rendimiento baja, se coloca un nuevo diseño en el mejor punto y se repite.
5. Cerca del óptimo, un modelo como $\hat{y} = 87.6 + 0.4x_1 + 0.2x_2 - 2.1x_1^2 - 1.8x_2^2 - 0.5x_1x_2$ tiene su punto estacionario muy cerca del centro: se ha llegado a la región del máximo.

:::figura[La misma estrategia en otro proceso: la concentración de un reactivo y el pH de la solución. El punto de partida está lejos del óptimo y la búsqueda necesita varios ciclos.]{componente="ResponseSurface"}
```yaml
modo: ascenso
factores:
  - nombre: Concentración
    min: 0
    max: 10
    unidad: g/l
  - nombre: pH
    min: 3
    max: 9
optimo: [6.5, 7.2]
maximo: 95
curvatura: 8
escala: [2, 1.2]
inicio: [1.5, 4]
paso: [0.5, 0.3]
ruido: 0.5
ciclos: 4
variable: Conversión
unidad: '%'
```
:::

## Propiedades

- **Es secuencial:** cada etapa usa lo aprendido en la anterior y concentra las corridas donde hay más que ganar.
- **El modelo plano es local:** solo describe la superficie cerca del diseño; por eso se recalcula al avanzar.
- **La dirección de ascenso depende de la escala de los factores codificados**: elegir los pasos de cada factor equivale a elegir cómo se comparan sus unidades.
- **El modelo cuadrático distingue máximos, mínimos y puntos silla** según los signos de los valores propios de $\mathbf{B}$.

## Errores comunes

- **Buscar el óptimo con un solo diseño grande** que cubra toda la región: gasta corridas en zonas sin interés y el modelo cuadrático puede no describir toda la región.
- **Seguir la trayectoria después de que la respuesta empezó a bajar**, gastando corridas cuesta abajo.
- **Extrapolar el modelo cuadrático** lejos de los puntos del diseño, donde puede predecir un óptimo que no existe.
- **Usar pasos que el proceso no admite**, como temperaturas fuera del rango seguro del equipo.

## Conexiones

La trayectoria de ascenso más pronunciado es el [[descenso-de-gradiente]] aplicado con experimentos en lugar de fórmulas, y el punto estacionario se clasifica con las [[condiciones-de-optimalidad-de-primer-y-segundo-orden]]. Los modelos de primer orden se ajustan con [[disenos-factoriales]] y los de segundo orden con el diseño compuesto central; cuando la región o el modelo son irregulares, se usan diseños óptimos.

## Formulario

:::formula[Modelo de primer orden]
$$
\hat{y} = b_0 + \sum_{i=1}^{k} b_i x_i
$$

- $x_i$: factor codificado; $b_i$: pendiente estimada; $k$: número de factores.
:::

:::formula[Trayectoria de ascenso más pronunciado]
$$
\mathbf{x}(s) = s\,\frac{\mathbf{b}}{\lVert \mathbf{b} \rVert}, \qquad s = 1, 2, \dots
$$

- $\mathbf{b} = (b_1, \dots, b_k)$: pendientes del plano; $s$: número de pasos.
:::

:::formula[Modelo de segundo orden y punto estacionario]
$$
\hat{y} = b_0 + \mathbf{x}^\top \mathbf{b} + \mathbf{x}^\top \mathbf{B}\mathbf{x}, \qquad \mathbf{x}_s = -\tfrac{1}{2}\mathbf{B}^{-1}\mathbf{b}
$$

- $\mathbf{B}$: matriz con $b_{ii}$ en la diagonal y $b_{ij}/2$ fuera de ella.
- $\mathbf{x}_s$: punto donde el gradiente del modelo es cero.
:::

:::formula[Conversión de unidades codificadas]
$$
x_i = \frac{\xi_i - c_i}{h_i}
$$

- $\xi_i$: valor del factor en sus unidades; $c_i$: centro del diseño; $h_i$: mitad del rango del diseño.
:::
