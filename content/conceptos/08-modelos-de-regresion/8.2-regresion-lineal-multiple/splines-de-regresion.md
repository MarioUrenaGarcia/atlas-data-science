---
id: splines-de-regresion
titulo: Splines de regresión
titulo_en: Regression splines
alias:
  - regresión por tramos
  - splines cúbicos de regresión
  - base de potencias truncadas
modulo: 8
submodulo: '8.2'
orden: 13
nivel: intermedio
prerrequisitos:
  - regresion-polinomial
  - splines-cubicos
etiquetas:
  - no linealidad
  - nodos
  - funciones base
  - flexibilidad
  - regresión múltiple
resumen: >
  Ajusta polinomios de grado bajo por tramos, unidos con suavidad en puntos llamados nodos; con una base de
  potencias truncadas el ajuste sigue siendo una regresión lineal por mínimos cuadrados.
formula: 'y = \sum_{k=0}^{3} \beta_k x^k + \sum_{j=1}^{K} \gamma_j (x - \kappa_j)_+^3 + \varepsilon'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: splines
    nombres:
      x: horas desde las 8 de la mañana
      y: demanda eléctrica (cientos de MW)
    valores:
      complejidad: 4
      n: 40
      ruido: 1.5
    casos:
      - nombre: 'Cuatro nodos'
        descripcion: 'Un spline cúbico con 4 nodos sigue la curva con 8 coeficientes.'
        valores: {complejidad: 4, n: 40, ruido: 1.5}
      - nombre: 'Sin nodos'
        descripcion: 'Sin nodos, el spline es un solo polinomio cúbico.'
        valores: {complejidad: 0, n: 40, ruido: 1.5}
      - nombre: 'Doce nodos con pocos datos'
        descripcion: 'Con 12 nodos y 20 observaciones, cada tramo tiene muy pocos puntos y el ajuste se vuelve inestable.'
        valores: {complejidad: 12, n: 20, ruido: 1.5}
referencias:
  - clave: hastie-esl
    capitulo: '5.2'
  - clave: james-isl
    capitulo: '7.4'
publicado: true
---

## Intuición

Para seguir la demanda eléctrica a lo largo del día, un polinomio de grado alto se vuelve inestable: cada coeficiente afecta toda la curva y un dato raro en la mañana mueve el ajuste de la tarde. Una alternativa es dividir el día en tramos y ajustar en cada uno un polinomio de grado bajo, por ejemplo cúbico, con la condición de que los pedazos se unan sin saltos ni quiebres.

Los puntos donde termina un tramo y empieza otro se llaman **nodos**. En cada nodo, el spline cúbico es continuo y también lo son su primera y su segunda derivada, así que a simple vista la curva parece de una sola pieza. Como cada tramo es local, un dato solo afecta la curva en su vecindad.

La flexibilidad se controla con el número de nodos y no con el grado, que se queda en 3. Más nodos permiten seguir formas más complicadas; demasiados vuelven a sobreajustar.

## Definición

Un **spline de regresión cúbico** con nodos $\kappa_1 < \dots < \kappa_K$ es una función que en cada intervalo entre nodos es un polinomio cúbico, con primera y segunda derivadas continuas en los nodos. Toda función así se escribe en la **base de potencias truncadas**:

$$f(x) = \beta_0 + \beta_1 x + \beta_2 x^2 + \beta_3 x^3 + \sum_{j=1}^{K} \gamma_j (x - \kappa_j)_+^3,$$

donde $\beta_0, \dots, \beta_3$ son los coeficientes del polinomio de base, $\gamma_j$ el coeficiente del nodo $j$, $K$ el número de nodos y $(u)_+ = \max(0, u)$ la parte positiva. El término $(x - \kappa_j)_+^3$ vale cero antes del nodo y añade un cambio en la tercera derivada a partir de él.

El modelo $y_i = f(x_i) + \varepsilon_i$ es lineal en los $K + 4$ coeficientes, así que se estima por mínimos cuadrados con una matriz de diseño de columnas $1, x, x^2, x^3, (x - \kappa_1)_+^3, \dots, (x - \kappa_K)_+^3$. Los nodos suelen colocarse en cuantiles de $x$ o igualmente espaciados. Con grado 1 en lugar de 3, la base $(x - \kappa_j)_+$ da una función lineal por tramos y continua.

## Cómo usar la visualización

Los puntos son 40 mediciones de la demanda; la curva punteada verde es la relación verdadera, la naranja el spline ajustado y las líneas grises verticales los nodos, igualmente espaciados. El panel compara el error cuadrático medio en los datos de entrenamiento y en 1000 datos nuevos, junto con el piso del ruido. Los controles fijan el número de nodos, las observaciones y el ruido. La reproducción, tras el botón de reinicio, agrega los nodos de uno en uno desde el cúbico simple.

Reproduce y observa cómo cada nodo nuevo deja que la curva se doble en otra región. Compara con la regresión polinomial: con 12 nodos y 20 datos, el spline también sobreajusta, pero sus oscilaciones son locales.

## Ejemplo

El rendimiento de un cultivo, en toneladas por hectárea, crece con la dosis de fertilizante hasta 5 unidades y después crece más despacio. Se mide en las dosis 0, 2, 4, 6, 8 y 10, con rendimientos 0, 2, 4, 5.5, 6.5 y 7.5. Se ajusta un spline lineal con un nodo en $\kappa = 5$:

$$\hat{y} = b_0 + b_1 x + c\,(x - 5)_+.$$

1. La columna del nodo es $(x - 5)_+ = (0, 0, 0, 1, 3, 5)$.
2. Antes del nodo los puntos están sobre $y = x$: $b_0 = 0$ y $b_1 = 1$.
3. Después del nodo la pendiente es $(7.5 - 5.5)/(10 - 6) = 0.5$, así que $c = 0.5 - 1 = -0.5$.
4. Comprobación en $x = 8$: $0 + 8 - 0.5 \times 3 = 6.5$. El ajuste es exacto y la función es continua en 5, donde vale 5.
5. El coeficiente $c$ es el cambio de pendiente en el nodo: cada unidad de fertilizante después de 5 rinde la mitad.

:::figura[Sin nodos: el spline es un solo cúbico. Esta curva es suave y un cúbico ya la sigue: su error en datos nuevos es 2.275, casi el piso del ruido, 2.25. Los nodos hacen falta cuando la forma cambia de una región a otra.]{componente="RegressionPlayground"}
```yaml
modo: splines
nombres:
  x: horas desde las 8 de la mañana
  y: demanda eléctrica (cientos de MW)
valores:
  complejidad: 0
  n: 40
  ruido: 1.5
```
:::

## Propiedades

- **Número de coeficientes:** un spline cúbico con $K$ nodos tiene $K + 4$ coeficientes; uno de grado $m$ tiene $K + m + 1$.
- **Suavidad en los nodos:** el spline cúbico es continuo con derivadas primera y segunda continuas; solo la tercera salta.
- **Ajuste local:** cada función base truncada actúa a partir de su nodo, así que un nodo agrega flexibilidad donde está.
- **Inferencia del modelo lineal:** como el modelo es lineal en los coeficientes, aplican errores estándar, bandas y pruebas $F$ para comparar números de nodos.
- **Bordes:** más allá del último nodo el cúbico puede crecer rápido; los splines naturales lo fuerzan a ser lineal fuera de los nodos extremos.

:::figura[Demasiados nodos: con 12 nodos y 20 observaciones, el error de entrenamiento baja a 0.282 mientras el de datos nuevos sube a 177: con tan pocos puntos por tramo, los nodos persiguen el ruido.]{componente="RegressionPlayground"}
```yaml
modo: splines
nombres:
  x: horas desde las 8 de la mañana
  y: demanda eléctrica (cientos de MW)
valores:
  complejidad: 12
  n: 20
  ruido: 1.5
```
:::

## Errores comunes

- **Ajustar polinomios separados en cada tramo.** Sin las condiciones en los nodos, la curva salta o se quiebra; la base truncada las impone automáticamente.
- **Creer que más nodos siempre mejoran.** El error de entrenamiento baja, pero el de datos nuevos sube cuando hay pocos puntos por tramo.
- **Confundir splines de regresión con splines de interpolación.** El [[splines-cubicos|spline de interpolación]] pasa por todos los puntos; el de regresión tiene pocos nodos y se ajusta por mínimos cuadrados.
- **Interpretar los coeficientes uno por uno.** Cada $\gamma_j$ es un cambio en la tercera derivada; lo interpretable es la curva completa.

:::figura[Pocos nodos bien usados: con 2 nodos, el spline ya sigue la curva y su error en datos nuevos es 2.532.]{componente="RegressionPlayground"}
```yaml
modo: splines
nombres:
  x: horas desde las 8 de la mañana
  y: demanda eléctrica (cientos de MW)
valores:
  complejidad: 2
  n: 40
  ruido: 1.5
```
:::

## Conexiones

Los splines de regresión resuelven las oscilaciones de la [[regresion-polinomial]] usando polinomios por tramos, como los [[splines-cubicos]] de interpolación pero ajustados por mínimos cuadrados. Son columnas nuevas de la [[regresion-lineal-multiple-en-forma-matricial|matriz de diseño]], así que comparten su inferencia. El número de nodos regula el equilibrio del [[sobreajuste-y-subajuste]].

## Formulario

:::formula[Spline cúbico en la base de potencias truncadas]
$$
f(x) = \beta_0 + \beta_1 x + \beta_2 x^2 + \beta_3 x^3 + \sum_{j=1}^{K} \gamma_j (x - \kappa_j)_+^3
$$

- $f(x)$: valor del spline en $x$.
- $\beta_0, \dots, \beta_3$: coeficientes del polinomio cúbico de base.
- $\gamma_j$: coeficiente asociado al nodo $j$.
- $\kappa_j$: posición del nodo $j$.
- $K$: número de nodos.
:::

:::formula[Parte positiva]
$$
(u)_+ = \max(0, u)
$$

- $u$: cualquier número real; la parte positiva vale $u$ si es positivo y 0 si no.
:::

:::formula[Spline lineal con un nodo]
$$
\hat{y} = b_0 + b_1 x + c\,(x - \kappa)_+
$$

- $b_0, b_1$: ordenada y pendiente antes del nodo.
- $c$: cambio de pendiente a partir del nodo.
- $\kappa$: posición del nodo.
:::

:::formula[Número de coeficientes]
$$
p = K + m + 1
$$

- $p$: número de coeficientes del spline.
- $K$: número de nodos.
- $m$: grado de los polinomios por tramo, 3 en el spline cúbico.
:::
