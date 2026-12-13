---
id: variables-indicadoras-dummy
titulo: Variables indicadoras (dummy)
titulo_en: Dummy variables
alias:
  - variables dummy
  - variables ficticias
  - variables binarias en regresión
modulo: 8
submodulo: '8.2'
orden: 9
nivel: intermedio
prerrequisitos:
  - regresion-lineal-multiple-en-forma-matricial
relaciones:
  - tipo: relacionado
    id: codificacion-one-hot
etiquetas:
  - variables categóricas
  - codificación
  - regresión múltiple
  - diferencia de medias
resumen: >
  Una columna que vale 1 en una categoría y 0 en otra permite meter un predictor categórico en la regresión; su
  coeficiente es la diferencia entre la categoría marcada y la de referencia, con lo demás fijo.
formula: 'y = \beta_0 + \beta_1 x + \beta_2 d + \varepsilon, \quad d \in \{0, 1\}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: dummy
    nombres:
      x: gasto en publicidad (miles de pesos)
      y: ventas semanales (miles de pesos)
    valores:
      pendiente: 1.5
      desplazamiento: 5
      ruido: 1.5
    casos:
      - nombre: 'Centro comercial arriba'
        descripcion: 'Las tiendas del centro comercial venden 5 mil pesos más con el mismo gasto: dos rectas paralelas.'
        valores: {pendiente: 1.5, desplazamiento: 5, ruido: 1.5}
      - nombre: 'Sin diferencia'
        descripcion: 'Con diferencia verdadera 0, las dos rectas casi se enciman y b₂ queda cerca de 0.'
        valores: {pendiente: 1.5, desplazamiento: 0, ruido: 1.5}
      - nombre: 'Centro comercial abajo'
        descripcion: 'Con diferencia -6, la recta del grupo B queda debajo y el coeficiente es negativo.'
        valores: {pendiente: 1.5, desplazamiento: -6, ruido: 1.5}
referencias:
  - clave: james-isl
    capitulo: '3.3'
  - clave: hastie-esl
publicado: true
---

## Intuición

Una cadena de tiendas quiere saber cómo dependen sus ventas del gasto en publicidad, pero sus tiendas son de dos tipos: en la calle y en centro comercial. El tipo de tienda no es un número, así que no puede entrar tal cual en una regresión. La solución es una columna nueva, $d$, que vale 1 para las tiendas de centro comercial y 0 para las de calle.

Con esa columna, el modelo $y = \beta_0 + \beta_1 x + \beta_2 d$ describe dos rectas con la misma pendiente. Para las tiendas de calle, $d = 0$ y queda $\beta_0 + \beta_1 x$; para las de centro comercial, $d = 1$ y la ordenada sube a $\beta_0 + \beta_2$. El coeficiente $\beta_2$ es la distancia vertical entre las dos rectas: cuánto más vende una tienda de centro comercial que una de calle con el mismo gasto en publicidad.

La categoría que recibe el 0 es la **categoría de referencia**: todo se mide contra ella.

## Definición

:::definicion
Una **variable indicadora** (variable dummy) de la categoría $c$ es

$$d_i = \mathbf{1}\{\text{la observación } i \text{ pertenece a } c\} = \begin{cases} 1 & \text{si pertenece a } c, \\ 0 & \text{si no.} \end{cases}$$

donde $\mathbf{1}\{\cdot\}$ es la función indicadora e $i$ numera las observaciones.
:::

En el modelo con un predictor numérico $x$ y una indicadora $d$,

$$y_i = \beta_0 + \beta_1 x_i + \beta_2 d_i + \varepsilon_i,$$

donde $y_i$ es la respuesta, $\beta_0$ la ordenada de la categoría de referencia ($d = 0$), $\beta_1$ la pendiente común, $\beta_2$ la diferencia de ordenada de la categoría marcada y $\varepsilon_i$ el error. La media de la respuesta es $\beta_0 + \beta_1 x$ en la referencia y $(\beta_0 + \beta_2) + \beta_1 x$ en la categoría marcada.

Una variable categórica con $k$ categorías se representa con $k - 1$ indicadoras; la categoría sin indicadora es la referencia. Los coeficientes se estiman por mínimos cuadrados como cualquier otro, porque la indicadora es solo una columna más de la matriz de diseño. El supuesto implícito de este modelo es que la pendiente de $x$ es la misma en todas las categorías.

## Cómo usar la visualización

Los puntos azules son las tiendas de calle ($d = 0$) y los naranjas las de centro comercial ($d = 1$). Las dos rectas son el ajuste del modelo con indicadora: tienen la misma pendiente y la línea punteada marca su separación, $b_2$. Los controles fijan la pendiente verdadera, la diferencia de ordenada del grupo B y el ruido; la diferencia de pendiente queda fija en este modelo, que no la estima. La reproducción, tras el botón de reinicio, agrega las tiendas de una en una.

Cambia la diferencia de ordenada y observa cómo se separan las rectas sin dejar de ser paralelas. Pon una diferencia de 0 y mira cuánto se aleja $b_2$ de cero solo por el ruido.

## Ejemplo

Un agrónomo compara el rendimiento de maíz, en toneladas por hectárea, en tres parcelas sin fertilizante (5, 6 y 7) y tres con fertilizante (8, 9 y 10). Define $d = 1$ para las parcelas con fertilizante y ajusta $y = b_0 + b_2 d$.

1. Matriz de diseño: columna de unos y columna $d = (0, 0, 0, 1, 1, 1)$.
2. Ecuaciones normales: $6 b_0 + 3 b_2 = \sum y_i = 45$ y $3 b_0 + 3 b_2 = \sum d_i y_i = 27$.
3. Restando: $3 b_0 = 18$, así que $b_0 = 6$; luego $b_2 = 9 - 6 = 3$.
4. Interpretación: $b_0 = 6$ es la media sin fertilizante y $b_2 = 3$ es la diferencia de medias, $9 - 6$.

Con una sola indicadora y sin otros predictores, la regresión reproduce la comparación de dos medias; la prueba $t$ de $\beta_2 = 0$ coincide con la prueba $t$ de dos muestras con varianzas iguales.

:::figura[Una indicadora sin efecto del gasto: con pendiente 0, las dos rectas son horizontales y b₂ = 3.44 estima la diferencia de medias entre los dos tipos de tienda, cuyo valor verdadero es 3.]{componente="RegressionPlayground"}
```yaml
modo: dummy
nombres:
  x: gasto en publicidad (miles de pesos)
  y: ventas semanales (miles de pesos)
valores:
  pendiente: 0
  desplazamiento: 3
  ruido: 1.5
```
:::

## Propiedades

- **Rectas paralelas:** sin interacción, la indicadora solo mueve la ordenada; la pendiente de $x$ es común.
- **Coeficiente relativo a la referencia:** $\beta_2$ compara la categoría marcada con la de referencia; cambiar la referencia cambia el signo del coeficiente, no el ajuste.
- **Equivalencia con la diferencia de medias:** sin otros predictores, $b_0 = \bar{y}_{\text{ref}}$ y $b_2 = \bar{y}_{c} - \bar{y}_{\text{ref}}$.
- **Ajuste por las demás variables:** con predictores numéricos, $b_2$ es la diferencia entre categorías a igual valor de $x$, no la diferencia de medias cruda.

:::figura[Coeficiente negativo: si las tiendas de centro comercial venden menos, b₂ = -5.52 y su recta queda por debajo; el ajuste es el mismo modelo, solo cambia el signo.]{componente="RegressionPlayground"}
```yaml
modo: dummy
nombres:
  x: gasto en publicidad (miles de pesos)
  y: ventas semanales (miles de pesos)
valores:
  pendiente: 1.5
  desplazamiento: -6
  ruido: 1.5
```
:::

## Errores comunes

- **Codificar categorías con números consecutivos.** Asignar 1, 2 y 3 a tres regiones impone que la diferencia entre la 1 y la 3 sea el doble que entre la 1 y la 2. Cada categoría necesita su propia indicadora.
- **Usar una indicadora por categoría junto con la ordenada.** Las indicadoras suman la columna de unos y el modelo deja de estar identificado; es la [[trampa-de-las-variables-dummy]].
- **Leer $\beta_2$ como diferencia de medias cruda.** Con otros predictores, $\beta_2$ compara a igual valor de ellos.
- **Suponer que las rectas son paralelas sin revisarlo.** Si la pendiente cambia entre categorías, el modelo con solo la indicadora promedia las dos pendientes y deja residuos con patrón.

:::figura[Pendientes distintas forzadas a ser paralelas: en estos datos la pendiente del grupo B es menor por 1, pero el modelo solo con indicadora ajusta rectas paralelas con pendiente común 1.09 y b₂ = -0.25, como si no hubiera diferencia, aunque el grupo B empieza 5 arriba; los residuos quedan con patrón.]{componente="RegressionPlayground"}
```yaml
modo: dummy
nombres:
  x: gasto en publicidad (miles de pesos)
  y: ventas semanales (miles de pesos)
valores:
  pendiente: 1.5
  desplazamiento: 5
  interaccion: -1
  ruido: 1.5
```
:::

## Conexiones

Las indicadoras son la versión para regresión de la [[codificacion-one-hot]] y se agregan como columnas de la [[regresion-lineal-multiple-en-forma-matricial|matriz de diseño]]. Incluir todas junto con la ordenada lleva a la [[trampa-de-las-variables-dummy]]. Si la pendiente de $x$ cambia entre categorías, se agregan [[terminos-de-interaccion]]. Las pruebas de sus coeficientes son las de la [[inferencia-sobre-los-coeficientes]], y el conjunto de indicadoras de una variable se prueba con [[pruebas-f-parciales]].

## Formulario

:::formula[Variable indicadora]
$$
d_i = \mathbf{1}\{\text{la observación } i \text{ pertenece a } c\}
$$

- $d_i$: valor de la indicadora en la observación $i$, 1 o 0.
- $\mathbf{1}\{\cdot\}$: función indicadora, vale 1 si la condición se cumple.
- $c$: categoría marcada.
:::

:::formula[Modelo con una indicadora]
$$
y_i = \beta_0 + \beta_1 x_i + \beta_2 d_i + \varepsilon_i
$$

- $y_i$: respuesta de la observación $i$.
- $x_i$: predictor numérico.
- $\beta_0$: ordenada de la categoría de referencia.
- $\beta_1$: pendiente común a las dos categorías.
- $\beta_2$: diferencia de ordenada de la categoría marcada respecto a la referencia.
- $\varepsilon_i$: error aleatorio.
:::

:::formula[Solo una indicadora]
$$
b_0 = \bar{y}_{\text{ref}}, \qquad b_2 = \bar{y}_{c} - \bar{y}_{\text{ref}}
$$

- $b_0, b_2$: estimaciones de mínimos cuadrados.
- $\bar{y}_{\text{ref}}$: media de la respuesta en la categoría de referencia.
- $\bar{y}_{c}$: media de la respuesta en la categoría marcada.
:::
