---
id: trampa-de-las-variables-dummy
titulo: Trampa de las variables dummy
titulo_en: Dummy variable trap
alias:
  - trampa de las variables indicadoras
  - colinealidad perfecta de indicadoras
modulo: 8
submodulo: '8.2'
orden: 10
nivel: intermedio
prerrequisitos:
  - variables-indicadoras-dummy
  - rango-de-una-matriz
  - ecuaciones-normales
etiquetas:
  - variables categóricas
  - colinealidad perfecta
  - identificabilidad
  - categoría de referencia
resumen: >
  Si se incluye una indicadora por cada categoría además de la ordenada, las indicadoras suman la columna de
  unos, la matriz de diseño pierde rango y los coeficientes dejan de estar determinados.
formula: '\sum_{c=1}^{k} d_{c} = \mathbf{1} \;\Rightarrow\; \det(\mathbf{X}^\top\mathbf{X}) = 0'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: trampa-dummy
referencias:
  - clave: james-isl
    capitulo: '3.3'
  - clave: angrist-pischke
publicado: true
---

## Intuición

Una cadena tiene tiendas en tres regiones: norte, centro y sur. Para meter la región en una regresión de ventas, alguien crea tres indicadoras, una por región, y las agrega junto con la ordenada. Cada tienda está en exactamente una región, así que en cada fila una de las tres indicadoras vale 1 y las otras 0: su suma es 1 en todas las filas, igual que la columna de la ordenada.

Eso significa que la información de la ordenada ya está contenida en las indicadoras. El modelo puede subir la ordenada 10 unidades y bajar las tres indicadoras 10 unidades, y las predicciones no cambian. Hay infinitas combinaciones de coeficientes con el mismo ajuste y los datos no pueden elegir entre ellas. Esa es la **trampa de las variables dummy**.

La salida es quitar una indicadora. La región sin indicadora se vuelve la referencia y los coeficientes de las otras miden la diferencia contra ella.

## Definición

Sea una variable categórica con $k$ categorías e indicadoras $d_1, \dots, d_k$, donde $d_c$ vale 1 en las observaciones de la categoría $c$. Como cada observación pertenece a una sola categoría,

$$d_1 + d_2 + \dots + d_k = \mathbf{1},$$

donde $\mathbf{1}$ es la columna de unos de la ordenada. Si la matriz de diseño $\mathbf{X}$ contiene la columna $\mathbf{1}$ y las $k$ indicadoras, sus columnas son linealmente dependientes: su rango es menor que su número de columnas. Entonces $\mathbf{X}^\top\mathbf{X}$ es singular, $\det(\mathbf{X}^\top\mathbf{X}) = 0$, y las ecuaciones normales $\mathbf{X}^\top\mathbf{X}\,\mathbf{b} = \mathbf{X}^\top\mathbf{y}$ tienen infinitas soluciones.

Las dos codificaciones válidas son:

- **Ordenada y $k - 1$ indicadoras:** se omite la indicadora de una categoría de referencia.
- **$k$ indicadoras sin ordenada:** cada coeficiente es entonces la media de su categoría (con los demás predictores fijos).

## Cómo usar la visualización

La vista trabaja con nueve tiendas, tres por región, cuyas ventas aparecen en la tabla de datos. Debajo se muestran la matriz de diseño, una fila por tienda, y la matriz $\mathbf{X}^\top\mathbf{X}$. El panel indica el rango de $\mathbf{X}$, el determinante de $\mathbf{X}^\top\mathbf{X}$ y los coeficientes cuando existen. La reproducción, tras el botón de reinicio, agrega las columnas de una en una. El interruptor omite la indicadora de la región sur.

Reproduce sin el interruptor y observa en qué columna el rango deja de crecer y el determinante cae a cero. Activa el interruptor y compara los coeficientes con las medias de cada región.

## Ejemplo

Las ventas mensuales, en miles de pesos, de las nueve tiendas son: norte 52, 48 y 50; centro 61, 63 y 62; sur 41, 45 y 43. Las medias por región son 50, 62 y 43.

1. Con ordenada y tres indicadoras, la suma de las columnas $d_{\text{norte}} + d_{\text{centro}} + d_{\text{sur}}$ es la columna de unos. La matriz de diseño tiene 4 columnas pero rango 3.
2. Por ejemplo, $\mathbf{b} = (0, 50, 62, 43)$ y $\mathbf{b} = (43, 7, 19, 0)$ dan exactamente las mismas predicciones: 50, 62 y 43 según la región.
3. Al omitir la indicadora del sur, la matriz tiene 3 columnas y rango 3. Las ecuaciones normales tienen solución única: $b_0 = 43$, $b_{\text{norte}} = 7$, $b_{\text{centro}} = 19$.
4. Interpretación: el sur, la referencia, vende 43 mil pesos en promedio; el norte vende 7 mil más y el centro 19 mil más.

:::figura[Con el sur como referencia: la matriz de diseño tiene rango 3 de 3 columnas, XᵀX tiene determinante distinto de cero y los coeficientes son 43, 7 y 19.]{componente="RegressionPlayground"}
```yaml
modo: trampa-dummy
valores:
  referencia: 1
```
:::

## Propiedades

- **Pérdida de rango exacta:** con ordenada y las $k$ indicadoras, el rango de $\mathbf{X}$ es una unidad menor que su número de columnas.
- **Las predicciones sí están determinadas:** el vector $\hat{\mathbf{y}}$ es la proyección sobre el espacio columna, que no cambia; lo que no se determina es cómo repartirlo entre los coeficientes.
- **Cualquier referencia sirve:** cambiar la categoría omitida cambia los coeficientes, pero no los valores ajustados ni los residuos.
- **Relación con la multicolinealidad:** es el caso extremo de [[multicolinealidad]], con una dependencia exacta en lugar de aproximada.

## Errores comunes

- **Confiar en que el programa lo resuelva.** Algunos programas eliminan una columna en silencio y otros devuelven un error o coeficientes absurdos; hay que saber cuál categoría quedó como referencia.
- **Pensar que el problema son los datos.** No hace falta más información: la dependencia viene de la codificación y aparece con cualquier tamaño de muestra.
- **Omitir la ordenada y además una indicadora.** Sin ordenada, se necesitan las $k$ indicadoras; quitar una también obliga a que la media de esa categoría sea cero.
- **Comparar coeficientes entre modelos con referencias distintas.** Un coeficiente de 7 contra el sur y uno de $-12$ contra el centro describen el mismo ajuste.

## Conexiones

La trampa surge al codificar con [[variables-indicadoras-dummy]] y se explica con el [[rango-de-una-matriz]]: columnas [[independencia-lineal|linealmente dependientes]] hacen singular la matriz de las [[ecuaciones-normales]]. Es la forma exacta de la [[multicolinealidad]], cuya versión aproximada mide el [[factor-de-inflacion-de-la-varianza-vif]].

## Formulario

:::formula[Dependencia de las indicadoras]
$$
d_1 + d_2 + \dots + d_k = \mathbf{1}
$$

- $d_c$: columna indicadora de la categoría $c$.
- $k$: número de categorías.
- $\mathbf{1}$: columna de unos de la ordenada.
:::

:::formula[Matriz singular]
$$
\det(\mathbf{X}^\top\mathbf{X}) = 0
$$

- $\mathbf{X}$: matriz de diseño con la ordenada y las $k$ indicadoras.
- $\mathbf{X}^\top\mathbf{X}$: matriz de las ecuaciones normales.
- $\det$: determinante; vale cero cuando la matriz no es invertible.
:::

:::formula[Ecuaciones normales]
$$
\mathbf{X}^\top\mathbf{X}\,\mathbf{b} = \mathbf{X}^\top\mathbf{y}
$$

- $\mathbf{b}$: vector de coeficientes estimados.
- $\mathbf{y}$: vector de respuestas.
- Con $\mathbf{X}^\top\mathbf{X}$ singular, el sistema tiene infinitas soluciones.
:::
