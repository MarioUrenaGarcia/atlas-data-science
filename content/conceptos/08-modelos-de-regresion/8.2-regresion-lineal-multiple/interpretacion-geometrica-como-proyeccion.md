---
id: interpretacion-geometrica-como-proyeccion
titulo: Interpretación geométrica como proyección
titulo_en: Least squares as orthogonal projection
alias:
  - proyección sobre el espacio columna
  - geometría de mínimos cuadrados
modulo: 8
submodulo: '8.2'
orden: 3
nivel: intermedio
prerrequisitos:
  - ecuaciones-normales
  - proyeccion-ortogonal
  - espacio-columna-espacio-fila-y-espacio-nulo
relaciones:
  - tipo: relacionado
    id: matriz-sombrero
etiquetas:
  - proyección ortogonal
  - espacio columna
  - geometría
  - residuos
  - regresión múltiple
resumen: >
  Los valores ajustados son la proyección ortogonal del vector de respuestas sobre el espacio generado por
  las columnas de X, y el vector de residuos es perpendicular a ese espacio.
formula: '\hat{\mathbf{y}} = \mathbf{X}\hat{\boldsymbol{\beta}} = \arg\min_{\mathbf{v} \in \operatorname{col}(\mathbf{X})} \lVert \mathbf{y} - \mathbf{v} \rVert, \qquad \mathbf{e} = \mathbf{y} - \hat{\mathbf{y}} \perp \operatorname{col}(\mathbf{X})'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: proyeccion
    valores:
      y1: 1
      y2: 2.5
      y3: 1.5
    casos:
      - nombre: 'Tres mediciones'
        descripcion: 'Con y = (1, 2.5, 1.5) la proyección es (1.42, 1.67, 1.92) y el residuo, (-0.42, 0.83, -0.42).'
        valores: {y1: 1, y2: 2.5, y3: 1.5}
      - nombre: 'Ajuste perfecto'
        descripcion: 'Con y = (0, 1, 2) la respuesta ya está en el plano: la proyección es y misma y el residuo es cero.'
        valores: {y1: 0, y2: 1, y3: 2}
      - nombre: 'Lejos del plano'
        descripcion: 'Con y = (3, -2, 3) el residuo es largo: la suma de cuadrados vale 16.67.'
        valores: {y1: 3, y2: -2, y3: 3}
referencias:
  - clave: hastie-esl
    capitulo: '3.2'
  - clave: strang
publicado: true
---

## Intuición

Hasta ahora cada observación se dibujó como un punto en el plano de $x$ contra $y$. Hay otra forma de ver los mismos datos: tomar las $n$ respuestas como un solo vector con $n$ coordenadas, una por observación. Con tres observaciones, $\mathbf{y}$ es una flecha en el espacio de tres dimensiones. Cada columna de la matriz de diseño, la de unos y la de los valores de $x$, también es una flecha en ese espacio.

Todos los vectores de predicciones que puede producir un modelo lineal, $\mathbf{X}\boldsymbol\beta$ para algún $\boldsymbol\beta$, son combinaciones de esas columnas: forman un plano que pasa por el origen, el **espacio columna**. Ajustar por mínimos cuadrados es buscar el punto de ese plano más cercano a $\mathbf{y}$.

El punto más cercano de un plano a un punto de fuera se encuentra bajando una perpendicular, como la sombra de un poste al mediodía. Ese pie de la perpendicular es $\hat{\mathbf{y}}$, y el segmento que falta, de $\hat{\mathbf{y}}$ a $\mathbf{y}$, es el vector de residuos, perpendicular al plano. Las ecuaciones normales dicen exactamente eso.

## Definición

:::definicion[Mínimos cuadrados como proyección]
Sea $\operatorname{col}(\mathbf{X}) = \{\mathbf{X}\boldsymbol{\beta} : \boldsymbol{\beta} \in \mathbb{R}^p\}$ el espacio columna de la matriz de diseño. El vector de valores ajustados
$$
\hat{\mathbf{y}} = \mathbf{X}\hat{\boldsymbol{\beta}} = \arg\min_{\mathbf{v} \in \operatorname{col}(\mathbf{X})} \lVert \mathbf{y} - \mathbf{v} \rVert
$$
es la proyección ortogonal de $\mathbf{y}$ sobre $\operatorname{col}(\mathbf{X})$, y el residuo $\mathbf{e} = \mathbf{y} - \hat{\mathbf{y}}$ es ortogonal a todo vector de ese espacio: $\mathbf{X}^\top\mathbf{e} = \mathbf{0}$.
:::

donde $\mathbf{y} \in \mathbb{R}^n$ es el vector de respuestas, $\mathbf{X}$ la matriz de diseño de $n \times p$, $\boldsymbol{\beta}$ un vector de coeficientes, $\lVert\cdot\rVert$ la norma euclidiana y $\arg\min$ el vector que alcanza el mínimo.

La proyección existe y es única aunque las columnas sean dependientes; lo que deja de ser único en ese caso es $\hat{\boldsymbol\beta}$.

## Cómo usar la visualización

El espacio tiene una dimensión por observación. Las flechas azules son las columnas de $\mathbf{X}$: la de unos y la de los valores de $x$, que aquí son $-1, 0, 1$. El plano sombreado es su espacio columna. La flecha naranja es $\mathbf{y}$, que se controla con los tres deslizadores; la verde es la proyección $\hat{\mathbf{y}}$ y la amarilla, el residuo $\mathbf{e}$. Abajo está la matriz sombrero, que lleva $\mathbf{y}$ a $\hat{\mathbf{y}}$. Tras el botón de reinicio, la reproducción deja caer $\mathbf{y}$ sobre el plano. La cámara se gira arrastrando.

Gira la escena hasta ver el plano de canto y comprueba el ángulo recto. Carga el caso de ajuste perfecto. Mueve una respuesta y observa que los productos punto siguen en cero.

## Ejemplo

Tres observaciones con $x = (-1, 0, 1)$ y $\mathbf{y} = (2, 1, 3)$.

1. Columnas: $\mathbf{1} = (1, 1, 1)$ y $\mathbf{x} = (-1, 0, 1)$; son perpendiculares, porque $\mathbf{1}\cdot\mathbf{x} = 0$.
2. Con columnas perpendiculares, la proyección es la suma de las proyecciones sobre cada una: $\frac{\mathbf{y}\cdot\mathbf{1}}{\mathbf{1}\cdot\mathbf{1}} = \frac{6}{3} = 2$ y $\frac{\mathbf{y}\cdot\mathbf{x}}{\mathbf{x}\cdot\mathbf{x}} = \frac{1}{2}$.
3. $\hat{\mathbf{y}} = 2\,(1, 1, 1) + 0.5\,(-1, 0, 1) = (1.5,\ 2,\ 2.5)$.
4. Residuo: $\mathbf{e} = (2, 1, 3) - (1.5, 2, 2.5) = (0.5,\ -1,\ 0.5)$.
5. Comprobación: $\mathbf{e}\cdot\mathbf{1} = 0$, $\mathbf{e}\cdot\mathbf{x} = -0.5 + 0.5 = 0$ y $\lVert\mathbf{e}\rVert^2 = 1.5$, la suma de cuadrados mínima.

:::figura[Respuesta del ejemplo: con y = (2, 1, 3) la proyección es (1.5, 2, 2.5) y el residuo (0.5, -1, 0.5) baja perpendicular al plano.]{componente="RegressionPlayground"}
```yaml
modo: proyeccion
valores:
  y1: 2
  y2: 1
  y3: 3
```
:::

## Propiedades

- **Pitágoras:** $\lVert\mathbf{y}\rVert^2 = \lVert\hat{\mathbf{y}}\rVert^2 + \lVert\mathbf{e}\rVert^2$; con datos centrados es la descomposición $\text{SST} = \text{SSR} + \text{SSE}$.
- **Idempotencia:** proyectar dos veces no cambia nada: la proyección de $\hat{\mathbf{y}}$ es $\hat{\mathbf{y}}$.
- **Solo importa el espacio:** cambiar las columnas por otras que generen el mismo espacio, por ejemplo cambiar unidades, no cambia $\hat{\mathbf{y}}$ ni $\mathbf{e}$.
- **R cuadrada como coseno:** con datos centrados, $R^2$ es el cuadrado del coseno del ángulo entre $\mathbf{y}$ y $\hat{\mathbf{y}}$.
- **Grados de libertad:** $\hat{\mathbf{y}}$ vive en un espacio de dimensión $p$ y $\mathbf{e}$ en su complemento, de dimensión $n - p$.

:::figura[Respuesta dentro del plano: con y = (0, 1, 2), que es 1 + x, la proyección coincide con y y el residuo desaparece.]{componente="RegressionPlayground"}
```yaml
modo: proyeccion
valores:
  y1: 0
  y2: 1
  y3: 2
```
:::

## Errores comunes

- **Confundir los dos espacios.** El dibujo de $x$ contra $y$ tiene un punto por observación; el de la proyección tiene una dimensión por observación y un punto, $\mathbf{y}$.
- **Pensar que el residuo es perpendicular a la recta del diagrama de dispersión.** Es perpendicular al espacio columna en $\mathbb{R}^n$; en el diagrama de dispersión los residuos son verticales.
- **Creer que columnas dependientes impiden ajustar.** La proyección existe; lo que no es único son los coeficientes.
- **Suponer que un residuo largo significa un error de cálculo.** Solo dice que $\mathbf{y}$ está lejos del espacio que el modelo puede alcanzar.

:::figura[Respuesta lejana: y = (3, -2, 3) se proyecta en (1.33, 1.33, 1.33) y deja un residuo largo, con suma de cuadrados 16.67; la recta no explica nada de su forma.]{componente="RegressionPlayground"}
```yaml
modo: proyeccion
valores:
  y1: 3
  y2: -2
  y3: 3
```
:::

## Conexiones

Es la [[proyeccion-ortogonal]] sobre el [[espacio-columna-espacio-fila-y-espacio-nulo|espacio columna]] de la matriz de diseño, y la ortogonalidad del residuo es la forma geométrica de las [[ecuaciones-normales]]. La matriz que realiza la proyección es la [[matriz-sombrero]].

## Formulario

:::formula[Proyección]
$$
\hat{\mathbf{y}} = \mathbf{X}(\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top\mathbf{y}
$$

- $\hat{\mathbf{y}}$: vector de valores ajustados; $\mathbf{X}$: matriz de diseño; $\mathbf{y}$: respuestas.
:::

:::formula[Ortogonalidad]
$$
\mathbf{X}^\top(\mathbf{y} - \hat{\mathbf{y}}) = \mathbf{0}
$$

- $\mathbf{y} - \hat{\mathbf{y}}$: vector de residuos; $\mathbf{0}$: vector de ceros.
:::

:::formula[Pitágoras]
$$
\lVert\mathbf{y}\rVert^2 = \lVert\hat{\mathbf{y}}\rVert^2 + \lVert\mathbf{e}\rVert^2
$$

- $\lVert\cdot\rVert$: norma euclidiana; $\mathbf{e}$: residuo.
:::

:::formula[Proyección sobre columnas perpendiculares]
$$
\hat{\mathbf{y}} = \sum_{j} \frac{\mathbf{y}\cdot\mathbf{x}_j}{\mathbf{x}_j\cdot\mathbf{x}_j}\,\mathbf{x}_j
$$

- $\mathbf{x}_j$: columna $j$ de $\mathbf{X}$; vale solo si las columnas son ortogonales entre sí.
:::
