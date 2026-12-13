---
id: terminos-de-interaccion
titulo: Términos de interacción
titulo_en: Interaction terms
alias:
  - interacción en regresión
  - efecto de interacción
  - modificación del efecto
modulo: 8
submodulo: '8.2'
orden: 11
nivel: intermedio
prerrequisitos:
  - variables-indicadoras-dummy
relaciones:
  - tipo: relacionado
    id: caracteristicas-de-interaccion
etiquetas:
  - interacción
  - pendientes distintas
  - regresión múltiple
  - modificación del efecto
resumen: >
  Un término producto x d permite que la pendiente de x cambie según el valor de otra variable; con una
  indicadora, el modelo ajusta una recta con pendiente propia para cada categoría.
formula: 'y = \beta_0 + \beta_1 x + \beta_2 d + \beta_3\, x d + \varepsilon'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: interaccion
    nombres:
      x: horas de capacitación
      y: piezas por hora
    valores:
      pendiente: 1.5
      desplazamiento: 5
      interaccion: -1
      ruido: 1.5
    casos:
      - nombre: 'Experiencia que satura'
        descripcion: 'Los operarios con experiencia empiezan 5 piezas arriba pero ganan 1 pieza menos por hora de capacitación.'
        valores: {pendiente: 1.5, desplazamiento: 5, interaccion: -1, ruido: 1.5}
      - nombre: 'Sin interacción'
        descripcion: 'Con diferencia de pendiente 0, las rectas salen casi paralelas y b₃ queda cerca de 0.'
        valores: {pendiente: 1.5, desplazamiento: 5, interaccion: 0, ruido: 1.5}
      - nombre: 'Rectas que se cruzan'
        descripcion: 'Con ordenada 10 arriba y pendiente 1.5 menor, las rectas se cruzan dentro del rango de x.'
        valores: {pendiente: 1.5, desplazamiento: 10, interaccion: -1.5, ruido: 1.5}
referencias:
  - clave: james-isl
    capitulo: '3.3'
  - clave: hastie-esl
publicado: true
---

## Intuición

Una fábrica capacita a sus operarios y mide cuántas piezas por hora producen. Los operarios nuevos mejoran mucho con cada hora de capacitación; los que ya tienen experiencia producen más desde el principio, pero ganan menos con cada hora, porque ya sabían buena parte de lo que se enseña. El efecto de la capacitación depende de la experiencia: las dos variables **interactúan**.

Un modelo con solo una indicadora de experiencia dibuja dos rectas paralelas y obliga a que la capacitación valga lo mismo para todos. Para que cada grupo tenga su propia pendiente se agrega el producto de las horas por la indicadora. Ese término vale cero para los nuevos y vale las horas de capacitación para los experimentados, así que su coeficiente es justamente la diferencia de pendientes entre los dos grupos.

Con interacción, ya no hay un único "efecto de la capacitación": hay uno por grupo.

## Definición

Con un predictor numérico $x$ y una indicadora $d$, el modelo con interacción es

$$y_i = \beta_0 + \beta_1 x_i + \beta_2 d_i + \beta_3\, x_i d_i + \varepsilon_i,$$

donde $y_i$ es la respuesta, $x_i d_i$ es el término de interacción (el producto de las dos variables) y $\varepsilon_i$ el error. Al sustituir los dos valores de $d$:

- Categoría de referencia ($d = 0$): $\beta_0 + \beta_1 x$.
- Categoría marcada ($d = 1$): $(\beta_0 + \beta_2) + (\beta_1 + \beta_3)\, x$.

Así, $\beta_0$ y $\beta_1$ son la ordenada y la pendiente de la referencia, $\beta_2$ es la diferencia de ordenadas (en $x = 0$) y $\beta_3$ la diferencia de pendientes. Si $\beta_3 \neq 0$, las rectas se cruzan en $x = -\beta_2/\beta_3$.

Con dos predictores numéricos, $y = \beta_0 + \beta_1 x_1 + \beta_2 x_2 + \beta_3 x_1 x_2$ hace que la pendiente de $x_1$ sea $\beta_1 + \beta_3 x_2$, una función de $x_2$. Las estimaciones se obtienen por mínimos cuadrados, porque el producto es una columna más de la matriz de diseño.

## Cómo usar la visualización

Los puntos azules son operarios nuevos ($d = 0$) y los naranjas operarios con experiencia ($d = 1$). Las dos rectas son el ajuste con interacción, cada una con su pendiente; la fórmula de arriba da los cuatro coeficientes. Los controles fijan la pendiente de los nuevos, cuánto más arriba empiezan los experimentados, cuánto cambia su pendiente y el ruido. La reproducción, tras el botón de reinicio, agrega los operarios de uno en uno.

Lleva la diferencia de pendiente a cero y observa que las rectas se vuelven casi paralelas. Aumenta la diferencia de ordenada y la de pendiente hasta que las rectas se crucen, y lee en la descripción dónde ocurre.

## Ejemplo

Se mide la producción de cuatro operarios: dos nuevos con 0 y 10 horas de capacitación producen 2 y 12 piezas por hora; dos con experiencia, con 0 y 10 horas, producen 4 y 9.

1. Columnas del diseño: unos, $x = (0, 10, 0, 10)$, $d = (0, 0, 1, 1)$ y $x d = (0, 0, 0, 10)$.
2. Cuatro observaciones y cuatro coeficientes: el ajuste pasa por los cuatro puntos.
3. Nuevos: la recta pasa por $(0, 2)$ y $(10, 12)$, así que $b_0 = 2$ y $b_1 = 1$.
4. Experimentados: ordenada 4 y pendiente $(9 - 4)/10 = 0.5$, así que $b_2 = 4 - 2 = 2$ y $b_3 = 0.5 - 1 = -0.5$.
5. Las rectas se cruzan en $x = -b_2/b_3 = -2/(-0.5) = 4$ horas: a partir de ahí, los nuevos producen más que los experimentados con la misma capacitación.

:::figura[Sin interacción verdadera: con diferencia de pendiente 0, el ajuste estima b₃ = 0.21, cerca de cero, y las dos rectas casi paralelas se separan por b₂ = 5.16.]{componente="RegressionPlayground"}
```yaml
modo: interaccion
nombres:
  x: horas de capacitación
  y: piezas por hora
valores:
  pendiente: 1.5
  desplazamiento: 5
  interaccion: 0
  ruido: 1.5
```
:::

## Propiedades

- **Efecto condicional:** la pendiente de $x$ es $\beta_1 + \beta_3 d$; no existe un efecto único de $x$.
- **Significado de $\beta_2$ con interacción:** es la diferencia entre grupos solo en $x = 0$; en otro punto la diferencia es $\beta_2 + \beta_3 x$.
- **Equivalencia con ajustes separados:** con una indicadora y su interacción, las estimaciones de cada recta coinciden con ajustar una regresión simple por grupo; el modelo conjunto comparte la estimación de la varianza del error.
- **Principio de jerarquía:** si se incluye $x d$, se incluyen también $x$ y $d$; sin ellos el término producto cambia de significado.

:::figura[Rectas que se cruzan: con los experimentados 10 piezas arriba y 1.5 menos de pendiente, el ajuste da b₂ = 10.20 y b₃ = -1.48, y las rectas se cruzan en x = 10.20/1.48 = 6.89 horas.]{componente="RegressionPlayground"}
```yaml
modo: interaccion
nombres:
  x: horas de capacitación
  y: piezas por hora
valores:
  pendiente: 1.5
  desplazamiento: 10
  interaccion: -1.5
  ruido: 1.5
```
:::

## Errores comunes

- **Interpretar $\beta_2$ como "el efecto del grupo".** Con interacción, $\beta_2$ es la diferencia en $x = 0$, que puede estar fuera de los datos; conviene centrar $x$ o reportar la diferencia en valores de interés.
- **Quitar los términos principales y dejar el producto.** Un modelo con $x d$ pero sin $d$ obliga a que las rectas tengan la misma ordenada.
- **Concluir que no hay interacción porque $b_3$ no es significativo.** Con pocos datos o mucho ruido, la prueba tiene poca potencia; no rechazar no prueba que las pendientes sean iguales.
- **Confundir interacción con correlación entre predictores.** La interacción es que el efecto de una variable cambie con otra, no que las dos variables estén relacionadas.

:::figura[Mucho ruido: con desviación 4 los dos grupos se enciman. Esta muestra estima b₃ = -0.99, pero con 30 operarios y este ruido el error estándar de b₃ ronda 0.5, así que otras semillas dan valores entre cero y -2.]{componente="RegressionPlayground"}
```yaml
modo: interaccion
nombres:
  x: horas de capacitación
  y: piezas por hora
valores:
  pendiente: 1.5
  desplazamiento: 5
  interaccion: -1
  ruido: 4
```
:::

## Conexiones

La interacción extiende las [[variables-indicadoras-dummy]], que solo mueven la ordenada, y es la versión para regresión de las [[caracteristicas-de-interaccion]]. Para probar si hace falta se usa la prueba $t$ de $\beta_3$ o, con varias interacciones, las [[pruebas-f-parciales]]. Los productos de una variable consigo misma llevan a la [[regresion-polinomial]]. Los productos suelen estar correlacionados con sus factores, lo que aumenta la [[multicolinealidad]] si no se centran las variables.

## Formulario

:::formula[Modelo con interacción]
$$
y_i = \beta_0 + \beta_1 x_i + \beta_2 d_i + \beta_3\, x_i d_i + \varepsilon_i
$$

- $y_i$: respuesta de la observación $i$.
- $x_i$: predictor numérico.
- $d_i$: indicadora de la categoría marcada, 0 o 1.
- $x_i d_i$: término de interacción.
- $\beta_0, \beta_1$: ordenada y pendiente de la categoría de referencia.
- $\beta_2$: diferencia de ordenadas en $x = 0$.
- $\beta_3$: diferencia de pendientes.
- $\varepsilon_i$: error aleatorio.
:::

:::formula[Recta de la categoría marcada]
$$
\mathbb{E}[y \mid x, d = 1] = (\beta_0 + \beta_2) + (\beta_1 + \beta_3)\, x
$$

- $\mathbb{E}[y \mid x, d = 1]$: media de la respuesta en la categoría marcada para el valor $x$.
- $\beta_0 + \beta_2$: ordenada de la categoría marcada.
- $\beta_1 + \beta_3$: pendiente de la categoría marcada.
:::

:::formula[Punto de cruce]
$$
x^{*} = -\frac{\beta_2}{\beta_3}
$$

- $x^{*}$: valor de $x$ donde las dos rectas se cortan.
- $\beta_2$: diferencia de ordenadas.
- $\beta_3$: diferencia de pendientes, distinta de cero.
:::

:::formula[Pendiente condicional con dos predictores numéricos]
$$
\frac{\partial\, \mathbb{E}[y]}{\partial x_1} = \beta_1 + \beta_3 x_2
$$

- $x_1, x_2$: predictores numéricos.
- $\beta_1$: pendiente de $x_1$ cuando $x_2 = 0$.
- $\beta_3$: cambio de la pendiente de $x_1$ por cada unidad de $x_2$.
:::
