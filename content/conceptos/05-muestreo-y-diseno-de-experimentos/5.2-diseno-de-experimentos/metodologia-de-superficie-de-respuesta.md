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
    curvatura: 2.5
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

- Observa la dirección de la trayectoria: es la de mayor pendiente en unidades codificadas, donde una unidad vale 5 °C en temperatura y 3 min en tiempo. Como el mapa usa unidades naturales, la trayectoria no se ve perpendicular a las curvas de nivel.
- Apaga la superficie real para ver el problema como lo ve el experimentador: solo los puntos medidos.
- Cambia la semilla: el ruido cambia los planos y el camino. Casi siempre el óptimo estimado queda cerca del real, pero a veces el modelo cuadrático sale casi plano en una dirección y su punto estacionario se aleja del diseño: entonces hacen falta más corridas.

## Ejemplo

En el primer diseño de la visualización, con temperatura $115 \pm 5$ °C y tiempo $20 \pm 3$ min, las cuatro esquinas y el centro dan rendimientos de 28.4, 39.6, 36.1, 47.0 y 38.1 % y el plano $\hat{y} = 37.84 + 5.50\,x_1 + 3.78\,x_2$ en unidades codificadas.

1. Pendientes: $b_1 = (39.6 + 47.0 - 28.4 - 36.1)/4 \approx 5.5$ y $b_2 = (36.1 + 47.0 - 28.4 - 39.6)/4 \approx 3.78$ (las lecturas sin redondear dan 5.50 y 3.78); la ordenada es el promedio de las cinco corridas, $b_0 = 189.2/5 = 37.84$.
2. Dirección de ascenso: $\mathbf{b}/\lVert\mathbf{b}\rVert = (5.50, 3.78)/6.67 = (0.82, 0.57)$ en unidades codificadas, es decir $0.82 \cdot 5 = 4.1$ °C y $0.57 \cdot 3 = 1.7$ min por paso.
3. Los puntos de la trayectoria son $(119.1, 21.7)$, $(123.2, 23.4)$, $(127.4, 25.1)$, ..., y el rendimiento sube de 44 % a 88 % a lo largo de 14 pasos, hasta $(172.7, 43.8)$.
4. Ahí un nuevo diseño da pendientes pequeñas, $(0.13, 0.83)$; el primer paso apenas mejora y el segundo baja. En el tercer diseño la pendiente ya es menor que la diferencia entre el centro y las esquinas: la curvatura domina.
5. Con los puntos axiales y centrales, el modelo cuadrático es $\hat{y} = 88.15 - 0.16x_1 + 0.23x_2 - 0.28x_1^2 - 0.24x_2^2 - 0.01x_1x_2$, con punto estacionario en $(172.1, 48.2)$, junto al óptimo real en $(172, 48)$.

:::figura[La misma estrategia en otro proceso: la concentración de un reactivo y el pH de la solución. El punto de partida, con 52 % de conversión, está lejos del óptimo; tras varios ciclos el óptimo estimado queda en (6.6, 7.2), junto al real en (6.5, 7.2).]{componente="ResponseSurface"}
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
curvatura: 2.5
escala: [2, 1.2]
inicio: [1.5, 4]
paso: [0.5, 0.3]
ruido: 0.5
ciclos: 4
semilla: 14
variable: Conversión
unidad: '%'
```
:::

## Propiedades

- **Es secuencial:** cada etapa usa lo aprendido en la anterior y concentra las corridas donde hay más que ganar.
- **El modelo plano es local:** solo describe la superficie cerca del diseño; por eso se recalcula al avanzar.
- **La dirección de ascenso depende de la escala de los factores codificados**: elegir los pasos de cada factor equivale a elegir cómo se comparan sus unidades.
- **El modelo cuadrático distingue máximos, mínimos y puntos silla** según los signos de los valores propios de $\mathbf{B}$.

:::figura[Propiedad de la escala: el mismo proceso, pero con pasos de 8 min en lugar de 3 para el tiempo. La dirección de ascenso cambia: el camino sube casi solo en tiempo, se pasa del óptimo y la búsqueda zigzaguea entre ciclos.]{componente="ResponseSurface"}
```yaml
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
curvatura: 2.5
escala: [18, 12]
inicio: [115, 20]
paso: [5, 8]
ruido: 0.4
variable: Rendimiento
unidad: '%'
```
:::

## Errores comunes

- **Buscar el óptimo con un solo diseño grande** que cubra toda la región: gasta corridas en zonas sin interés y el modelo cuadrático puede no describir toda la región.
- **Seguir la trayectoria después de que la respuesta empezó a bajar**, gastando corridas cuesta abajo.
- **Extrapolar el modelo cuadrático** lejos de los puntos del diseño, donde puede predecir un óptimo que no existe.
- **Usar pasos que el proceso no admite**, como temperaturas fuera del rango seguro del equipo.

:::figura[Error de extrapolar el modelo cuadrático: con esta semilla, el modelo final sale casi plano en el tiempo y su punto estacionario cae en 37.9 min, más de cuatro unidades codificadas por debajo del centro del último diseño, donde no hay datos. El óptimo real está en 48 min.]{componente="ResponseSurface"}
```yaml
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
curvatura: 2.5
escala: [18, 12]
inicio: [115, 20]
paso: [5, 3]
ruido: 0.4
semilla: 5
variable: Rendimiento
unidad: '%'
```
:::

## Conexiones

La trayectoria de ascenso más pronunciado es el [[descenso-de-gradiente]] aplicado con experimentos en lugar de fórmulas, y el punto estacionario se clasifica con las [[condiciones-de-optimalidad-de-primer-y-segundo-orden]]. Los modelos de primer orden se ajustan con [[disenos-factoriales]] y los de segundo orden con el diseño compuesto central; cuando la región o el modelo son irregulares, se usan diseños óptimos.

## Formulario

:::formula[Modelo de primer orden]
$$
\hat{y} = b_0 + \sum_{i=1}^{k} b_i x_i
$$

- $\hat{y}$: respuesta predicha; $b_0$: ordenada en el centro del diseño.
- $x_i$: factor $i$ codificado; $b_i$: pendiente estimada; $k$: número de factores.
:::

:::formula[Trayectoria de ascenso más pronunciado]
$$
\mathbf{x}(s) = s\,\frac{\mathbf{b}}{\lVert \mathbf{b} \rVert}, \qquad s = 1, 2, \dots
$$

- $\mathbf{x}(s)$: punto de la trayectoria tras $s$ pasos, en unidades codificadas.
- $\mathbf{b} = (b_1, \dots, b_k)$: pendientes del plano; $\lVert \mathbf{b} \rVert$: su longitud; $s$: número de pasos.
:::

:::formula[Modelo de segundo orden y punto estacionario]
$$
\hat{y} = b_0 + \mathbf{x}^\top \mathbf{b} + \mathbf{x}^\top \mathbf{B}\mathbf{x}, \qquad \mathbf{x}_s = -\tfrac{1}{2}\mathbf{B}^{-1}\mathbf{b}
$$

- $\hat{y}$: respuesta predicha; $b_0$: ordenada; $\mathbf{x}$: vector de factores codificados.
- $\mathbf{b}$: vector de pendientes; $\mathbf{B}$: matriz con $b_{ii}$ en la diagonal y $b_{ij}/2$ fuera de ella.
- $\mathbf{x}_s$: punto donde el gradiente del modelo es cero; $^{-1}$: inversa.
:::

:::formula[Conversión de unidades codificadas]
$$
x_i = \frac{\xi_i - c_i}{h_i}
$$

- $\xi_i$: valor del factor en sus unidades; $c_i$: centro del diseño; $h_i$: mitad del rango del diseño.
:::
