---
id: pca-mediante-svd
titulo: PCA mediante SVD
titulo_en: PCA via singular value decomposition
alias:
  - componentes principales por descomposición en valores singulares
  - PCA con SVD
modulo: 9
submodulo: '9.1'
orden: 8
nivel: intermedio
prerrequisitos:
  - analisis-de-componentes-principales
  - descomposicion-en-valores-singulares
relaciones:
  - tipo: relacionado
    id: aproximacion-de-bajo-rango
etiquetas:
  - valores singulares
  - componentes principales
  - álgebra lineal numérica
  - reducción de dimensión
resumen: >
  Calcula las componentes principales directamente de la matriz de datos centrada con su
  descomposición en valores singulares, sin formar la matriz de covarianza.
formula: '\mathbf{X}_c = \mathbf{U}\mathbf{D}\mathbf{V}^\top, \qquad \lambda_k = \frac{d_k^2}{n - 1}, \qquad \mathbf{Z} = \mathbf{U}\mathbf{D}'
visualizacion:
  componente: MultivariateDataViz
  parametros:
    modo: svd
    n: 8
    semilla: 1
referencias:
  - clave: hastie-esl
  - clave: strang
publicado: true
---

## Intuición

Las componentes principales son los vectores propios de la matriz de covarianza. Pero formar esa matriz no es necesario, y a veces conviene no hacerlo: al multiplicar la matriz de datos por su transpuesta se elevan al cuadrado los números y se pierde precisión, y con muchas variables la matriz de covarianza ni siquiera cabe en memoria.

La **descomposición en valores singulares** (SVD) separa la propia tabla de datos centrada en tres piezas: direcciones en el espacio de las variables, intensidades y coordenadas de cada observación. Las direcciones son exactamente las componentes principales, las intensidades al cuadrado dan sus varianzas y las coordenadas multiplicadas por las intensidades son las puntuaciones.

La SVD tiene además una lectura de capas. La tabla centrada es la suma de capas simples, cada una de rango uno, ordenadas de la más fuerte a la más débil. Quedarse con las primeras capas es reconstruir la tabla con pocas componentes, y lo que falta es exactamente la suma de las intensidades descartadas al cuadrado.

## Definición

:::definicion[Componentes principales con la SVD]
Sea $\mathbf{X}_c$ la matriz de datos centrada, de $n \times p$, con filas $(\mathbf{x}_i - \bar{\mathbf{x}})^\top$. Su descomposición en valores singulares es
$$
\mathbf{X}_c = \mathbf{U} \mathbf{D} \mathbf{V}^\top = \sum_{k=1}^{r} d_k\, \mathbf{u}_k \mathbf{v}_k^\top,
$$
con $\mathbf{U}$ de $n \times r$ y $\mathbf{V}$ de $p \times r$ con columnas ortonormales, $\mathbf{D} = \operatorname{diag}(d_1, \dots, d_r)$ y $d_1 \ge \dots \ge d_r > 0$. Entonces:

- las columnas $\mathbf{v}_k$ de $\mathbf{V}$ son las direcciones principales;
- la varianza de la componente $k$ es $\lambda_k = d_k^2 / (n - 1)$;
- las puntuaciones son $\mathbf{Z} = \mathbf{X}_c \mathbf{V} = \mathbf{U} \mathbf{D}$.
:::

La razón es que $\mathbf{S} = \frac{1}{n - 1} \mathbf{X}_c^\top \mathbf{X}_c = \mathbf{V} \frac{\mathbf{D}^2}{n - 1} \mathbf{V}^\top$, que es la descomposición espectral de $\mathbf{S}$. Para el análisis con la matriz de correlación, la SVD se aplica a los datos estandarizados.

:::nota[Qué significa cada símbolo]
- $\mathbf{X}_c$: datos centrados, una fila por observación; $n$: número de observaciones; $p$: número de variables.
- $\mathbf{x}_i$: observación $i$; $\bar{\mathbf{x}}$: vector de medias; $\top$: transpuesta.
- $\mathbf{U}$: vectores singulares izquierdos $\mathbf{u}_k$, uno por componente, con $n$ entradas.
- $\mathbf{V}$: vectores singulares derechos $\mathbf{v}_k$, las direcciones principales, con $p$ entradas.
- $\mathbf{D}$: matriz diagonal de valores singulares $d_k$; $r$: rango de $\mathbf{X}_c$, a lo más $\min(n - 1, p)$.
- $\lambda_k$: varianza de la componente $k$; $\mathbf{S}$: matriz de covarianza muestral.
- $\mathbf{Z}$: matriz de puntuaciones; $d_k\, \mathbf{u}_k \mathbf{v}_k^\top$: capa de rango uno.
:::

## Cómo usar la visualización

A la izquierda está la matriz centrada $\mathbf{X}_c$ de ocho observaciones de tres variables; a su lado, la reconstrucción $\mathbf{X}_{(r)} = \sum_{k \le r} d_k \mathbf{u}_k \mathbf{v}_k^\top$, con el mismo color para el mismo valor. Abajo están $\mathbf{D}$ y $\mathbf{V}^\top$, con las capas ya usadas resaltadas. Al reproducir se agrega una capa por paso y el encabezado da el error cuadrático restante como suma de los $d_k^2$ descartados.

Con la semilla inicial, $d_1 = 5.55$, $d_2 = 1.78$ y $d_3 = 0.83$. Observa que con una sola capa la reconstrucción ya copia el patrón de colores de $\mathbf{X}_c$: el error es $1.78^2 + 0.83^2 = 3.85$ de 34.63, y se reconstruye el 88.9 %. Con dos capas el error baja a 0.69 y con tres es cero.

## Ejemplo

Cuatro parcelas con dosis de fertilizante $x_1 = (2, 4, 6, 8)$ y rendimiento $x_2 = (1, 3, 4, 8)$. Las medias son 5 y 4.

1. Datos centrados: $\mathbf{X}_c$ tiene filas $(-3, -3)$, $(-1, -1)$, $(1, 0)$ y $(3, 4)$; la suma de sus cuadrados es 46.
2. La SVD da $d_1 = 6.723$ y $d_2 = 0.892$; se comprueba que $6.723^2 + 0.892^2 = 45.20 + 0.80 = 46$.
3. Direcciones: $\mathbf{v}_1 = (0.658,\ 0.753)$ y $\mathbf{v}_2 = (0.753,\ -0.658)$.
4. Varianzas: $\lambda_1 = 45.20/3 = 15.07$ y $\lambda_2 = 0.80/3 = 0.27$. Su suma, 15.33, es la traza de $\mathbf{S}$: $20/3 + 26/3$.
5. Puntuaciones en CP1, $\mathbf{X}_c \mathbf{v}_1$: para la última parcela, $3 \cdot 0.658 + 4 \cdot 0.753 = 4.99$.
6. Con una capa, la reconstrucción de esa parcela es $4.99\,\mathbf{v}_1 = (3.28,\ 3.76)$, contra $(3, 4)$ reales; el error total es $d_2^2 = 0.80$.

:::figura[El ejemplo: con una capa, la reconstrucción de las cuatro parcelas solo falla en 0.80 de 46 unidades; con dos es exacta.]{componente="MultivariateDataViz"}
```yaml
modo: svd
datos: [[2, 1], [4, 3], [6, 4], [8, 8]]
nombres: [fertilizante, rendimiento]
contexto: Cuatro parcelas; fertilizante en kilogramos por hectárea y rendimiento en toneladas por hectárea.
```
:::

## Propiedades

- **Equivalencia con la descomposición espectral:** $\mathbf{X}_c^\top \mathbf{X}_c = \mathbf{V} \mathbf{D}^2 \mathbf{V}^\top$, de modo que $\mathbf{V}$ y $d_k^2/(n-1)$ son los vectores y valores propios de $\mathbf{S}$.
- **Teorema de Eckart y Young:** $\mathbf{X}_{(q)} = \sum_{k \le q} d_k \mathbf{u}_k \mathbf{v}_k^\top$ es la matriz de rango $q$ más cercana a $\mathbf{X}_c$ en norma de Frobenius, con error $\|\mathbf{X}_c - \mathbf{X}_{(q)}\|_F^2 = \sum_{k > q} d_k^2$.
- **Rango limitado:** al centrar se pierde un grado de libertad, así que hay a lo más $\min(n - 1, p)$ valores singulares distintos de cero.
- **Estabilidad numérica:** la SVD trabaja con $\mathbf{X}_c$ y no con $\mathbf{X}_c^\top \mathbf{X}_c$, cuyo número de condición es el cuadrado del de $\mathbf{X}_c$.
- **Datos de rango uno:** si todas las observaciones caen sobre una recta, solo $d_1$ es distinto de cero y una capa reconstruye todo.

:::figura[Datos sobre una recta, con $x_2 = 2x_1$: $d_1 = 5$, $d_2 = 0$, y la primera capa reconstruye la tabla sin error.]{componente="MultivariateDataViz"}
```yaml
modo: svd
datos: [[1, 2], [2, 4], [3, 6], [4, 8]]
```
:::

## Errores comunes

- **No centrar los datos.** La SVD de la matriz sin centrar mezcla la media con la variación: su primer vector singular apunta hacia el vector de medias y no es la primera componente principal.
- **Olvidar el factor $n - 1$.** Los valores singulares no son varianzas; la varianza de la componente es $d_k^2/(n - 1)$.
- **Esperar $p$ componentes útiles con pocas observaciones.** Con $n \le p$ hay a lo más $n - 1$ valores singulares distintos de cero: en la figura de abajo, tres observaciones de cuatro variables dan $d_3 = d_4 = 0$.
- **Confundir $\mathbf{U}$ con las puntuaciones.** Las puntuaciones son $\mathbf{U}\mathbf{D}$; $\mathbf{U}$ las tiene normalizadas a largo 1.

:::figura[Tres observaciones de cuatro variables: solo $d_1 = 2.77$ y $d_2 = 1.73$ son distintos de cero, y dos capas bastan.]{componente="MultivariateDataViz"}
```yaml
modo: svd
datos: [[1, 2, 0, 3], [2, 1, 1, 5], [4, 3, 2, 4]]
```
:::

## Conexiones

Es la forma práctica de calcular el [[analisis-de-componentes-principales]] mediante la [[descomposicion-en-valores-singulares]]. Su lectura por capas es la [[aproximacion-de-bajo-rango]], el error que deja es la varianza no explicada de la [[varianza-explicada-y-grafico-de-sedimentacion]], y las matrices $\mathbf{U}\mathbf{D}$ y $\mathbf{V}$ dan las coordenadas de las [[cargas-y-puntuaciones-de-componentes]] y del [[biplot]].

## Formulario

:::formula[Descomposición de los datos centrados]
$$
\mathbf{X}_c = \mathbf{U} \mathbf{D} \mathbf{V}^\top = \sum_{k=1}^{r} d_k\, \mathbf{u}_k \mathbf{v}_k^\top
$$

- $\mathbf{X}_c$: datos centrados de $n \times p$; $\mathbf{U}$, $\mathbf{V}$: vectores singulares izquierdos y derechos.
- $\mathbf{D}$: valores singulares $d_k$ en la diagonal; $r$: rango.
:::

:::formula[Varianzas de las componentes]
$$
\lambda_k = \frac{d_k^2}{n - 1}
$$

- $\lambda_k$: varianza de la componente $k$; $d_k$: valor singular $k$; $n$: número de observaciones.
:::

:::formula[Puntuaciones]
$$
\mathbf{Z} = \mathbf{X}_c \mathbf{V} = \mathbf{U} \mathbf{D}
$$

- $\mathbf{Z}$: puntuaciones, una fila por observación y una columna por componente.
:::

:::formula[Relación con la covarianza]
$$
\mathbf{S} = \frac{1}{n - 1} \mathbf{X}_c^\top \mathbf{X}_c = \mathbf{V}\, \frac{\mathbf{D}^2}{n - 1}\, \mathbf{V}^\top
$$

- $\mathbf{S}$: matriz de covarianza muestral; la igualdad es su descomposición espectral.
:::

:::formula[Error de la reconstrucción de rango q]
$$
\|\mathbf{X}_c - \mathbf{X}_{(q)}\|_F^2 = \sum_{k=q+1}^{r} d_k^2, \qquad \mathbf{X}_{(q)} = \sum_{k=1}^{q} d_k\, \mathbf{u}_k \mathbf{v}_k^\top
$$

- $\|\cdot\|_F$: norma de Frobenius, raíz de la suma de los cuadrados de las entradas; $q$: capas conservadas.
:::
